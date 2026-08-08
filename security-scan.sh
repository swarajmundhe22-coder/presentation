#!/bin/bash
set -e
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
echo "=== PCM Security Scan ==="
ISSUES=0

echo -e "\n${YELLOW}[1/4] Python Security Scan (bandit)${NC}"
if command -v bandit &> /dev/null; then
    bandit -r api.py database.py -f json -o /tmp/bandit-report.json --severity-level medium 2>/dev/null || true
    if [ -f /tmp/bandit-report.json ]; then
        HIGH=$(python -c "import json; d=json.load(open('/tmp/bandit-report.json')); print(len([r for r in d.get('results',[]) if r.get('issue_severity') in ('HIGH','CRITICAL')]))" 2>/dev/null || echo 0)
        echo "  HIGH/CRITICAL: $HIGH"
        if [ "$HIGH" -gt 0 ]; then echo -e "  ${RED}FAIL${NC}"; ISSUES=$((ISSUES + HIGH)); else echo -e "  ${GREEN}PASS${NC}"; fi
    fi
else echo -e "  ${YELLOW}SKIP - pip install bandit${NC}"; fi

echo -e "\n${YELLOW}[2/4] Python Dependency Audit${NC}"
if command -v pip-audit &> /dev/null; then
    pip-audit -r requirements.txt --output /tmp/pip-audit.json --format json 2>/dev/null || true
    if [ -f /tmp/pip-audit.json ]; then
        VULNS=$(python -c "import json; d=json.load(open('/tmp/pip-audit.json')); print(len(d.get('dependencies',[])))" 2>/dev/null || echo 0)
        echo "  Vulnerable: $VULNS"
        if [ "$VULNS" -gt 0 ]; then echo -e "  ${RED}FAIL${NC}"; ISSUES=$((ISSUES + VULNS)); else echo -e "  ${GREEN}PASS${NC}"; fi
    fi
else echo -e "  ${YELLOW}SKIP${NC}"; fi

echo -e "\n${YELLOW}[3/4] Frontend Audit${NC}"
if [ -d report-ui ]; then
    cd report-ui
    npm audit --json > /tmp/npm-audit.json 2>/dev/null || true
    NPM_VULNS=$(python -c "import json; d=json.load(open('/tmp/npm-audit.json')); v=d.get('metadata',{}).get('vulnerabilities',{}); print(v.get('high',0)+v.get('critical',0))" 2>/dev/null || echo 0)
    cd ..
    echo "  High/Critical: $NPM_VULNS"
    if [ "$NPM_VULNS" -gt 0 ]; then echo -e "  ${RED}FAIL${NC}"; ISSUES=$((ISSUES + NPM_VULNS)); else echo -e "  ${GREEN}PASS${NC}"; fi
else echo -e "  ${YELLOW}SKIP${NC}"; fi

echo -e "\n${YELLOW}[4/4] Secret Scanning${NC}"
SECRETS=$(grep -rn '= ["'\''A-Za-z0-9+/]\{20,\}["'\'']' api.py database.py 2>/dev/null | grep -v os.environ | grep -v warnings.warn | grep -v CHANGE_ME || true)
if [ -n "$SECRETS" ]; then echo -e "  ${RED}FAIL${NC}"; ISSUES=$((ISSUES + 1)); else echo -e "  ${GREEN}PASS${NC}"; fi

echo -e "\n=========================================="
if [ "$ISSUES" -eq 0 ]; then echo -e "${GREEN}ALL CHECKS PASSED${NC}"; else echo -e "${RED}$ISSUES ISSUE(S) FOUND${NC}"; fi
exit $ISSUES
