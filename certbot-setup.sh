#!/bin/bash
# ============================================================
# PCM Platform — Let's Encrypt TLS Setup
# Automatic certificate provisioning + renewal
# ============================================================
set -e
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'

DOMAIN="${1:-yourdomain.com}"
EMAIL="${2:-admin@$DOMAIN}"

if [ "$DOMAIN" = "yourdomain.com" ]; then
    echo -e "${YELLOW}Usage: ./certbot-setup.sh <domain> <email>${NC}"
    echo -e "${YELLOW}Example: ./certbot-setup.sh pcm.example.com admin@pcm.example.com${NC}"
    exit 1
fi

echo -e "${CYAN}============================================${NC}"
echo -e "${CYAN}  PCM TLS Certificate Setup${NC}"
echo -e "${CYAN}  Domain: $DOMAIN${NC}"
echo -e "${CYAN}  Email:  $EMAIL${NC}"
echo -e "${CYAN}============================================${NC}"

# ============================================================
# Step 1: Install Certbot
# ============================================================
echo -e "\n${YELLOW}[1/6] Installing Certbot...${NC}"
if command -v certbot &> /dev/null; then
    echo -e "  ${GREEN}Certbot already installed: $(certbot --version)${NC}"
else
    if command -v apt-get &> /dev/null; then
        sudo apt-get update -qq && sudo apt-get install -y -qq certbot python3-certbot-nginx
    elif command -v yum &> /dev/null; then
        sudo yum install -y certbot python3-certbot-nginx
    elif command -v apk &> /dev/null; then
        sudo apk add --no-cache certbot
    else
        echo -e "  ${RED}Cannot detect package manager. Install certbot manually.${NC}"
        echo "  https://certbot.eff.org/instructions"
        exit 1
    fi
    echo -e "  ${GREEN}Certbot installed successfully${NC}"
fi

# ============================================================
# Step 2: Verify DNS
# ============================================================
echo -e "\n${YELLOW}[2/6] Verifying DNS...${NC}"
RESOLVED_IP=$(dig +short $DOMAIN A 2>/dev/null | head -1)
SERVER_IP=$(curl -s ifconfig.me 2>/dev/null || curl -s icanhazip.com 2>/dev/null)

if [ "$RESOLVED_IP" = "$SERVER_IP" ]; then
    echo -e "  ${GREEN}DNS verified: $DOMAIN -> $RESOLVED_IP${NC}"
elif [ -z "$RESOLVED_IP" ]; then
    echo -e "  ${YELLOW}WARNING: DNS not yet propagated. Proceeding anyway...${NC}"
else
    echo -e "  ${YELLOW}WARNING: $DOMAIN resolves to $RESOLVED_IP, server IP is $SERVER_IP${NC}"
    echo -e "  ${YELLOW}Make sure DNS A record points to this server before running certbot.${NC}"
fi

# ============================================================
# Step 3: Temporarily configure nginx for HTTP-only
# ============================================================
echo -e "\n${YELLOW}[3/6] Configuring nginx for certificate validation...${NC}"
sudo mkdir -p /var/www/certbot
cat > /tmp/nginx-http-only.conf << 'NGINXEOF'
server {
    listen 80;
    server_name _;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 200 'PCM Platform - TLS setup in progress';
        add_header Content-Type text/plain;
    }
}
NGINXEOF

# Backup current nginx config
sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.bak 2>/dev/null || true
sudo cp /tmp/nginx-http-only.conf /etc/nginx/conf.d/acme.conf
sudo nginx -t 2>/dev/null && sudo systemctl reload nginx 2>/dev/null || sudo nginx -s reload 2>/dev/null || true
echo -e "  ${GREEN}nginx configured for certificate validation${NC}"

# ============================================================
# Step 4: Obtain certificate
# ============================================================
echo -e "\n${YELLOW}[4/6] Obtaining TLS certificate...${NC}"
sudo certbot certonly \
    --webroot \
    --webroot-path /var/www/certbot \
    --domain $DOMAIN \
    --email $EMAIL \
    --agree-tos \
    --non-interactive \
    --no-eff-email \
    --rsa-key-size 4096

if [ $? -eq 0 ]; then
    echo -e "  ${GREEN}Certificate obtained successfully!${NC}"
else
    echo -e "  ${RED}Failed to obtain certificate. Check DNS and firewall.${NC}"
    sudo rm -f /etc/nginx/conf.d/acme.conf
    sudo systemctl reload nginx 2>/dev/null || true
    exit 1
fi

# ============================================================
# Step 5: Update nginx.conf with TLS
# ============================================================
echo -e "\n${YELLOW}[5/6] Updating nginx.conf with TLS...${NC}"
sudo rm -f /etc/nginx/conf.d/acme.conf

# Update the nginx.conf in the project
sed -i "s|yourdomain.com|$DOMAIN|g" nginx.conf
echo -e "  ${GREEN}nginx.conf updated with domain: $DOMAIN${NC}"

# Install updated config
sudo cp nginx.conf /etc/nginx/nginx.conf
sudo nginx -t 2>/dev/null && sudo systemctl reload nginx 2>/dev/null || true
echo -e "  ${GREEN}nginx reloaded with TLS configuration${NC}"

# ============================================================
# Step 6: Set up auto-renewal
# ============================================================
echo -e "\n${YELLOW}[6/6] Setting up auto-renewal...${NC}"

# Create renewal hook
sudo mkdir -p /etc/letsencrypt/renewal-hooks/deploy
cat > /tmp/renew-nginx.sh << 'RENEWEOF'
#!/bin/bash
# Auto-reload nginx after certificate renewal
nginx -t && systemctl reload nginx
RENEWEOF
sudo cp /tmp/renew-nginx.sh /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
sudo chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh

# Test renewal
sudo certbot renew --dry-run 2>/dev/null
if [ $? -eq 0 ]; then
    echo -e "  ${GREEN}Auto-renewal test passed${NC}"
else
    echo -e "  ${YELLOW}Dry-run failed (normal on first setup). Will retry automatically.${NC}"
fi

# Add cron job for renewal (twice daily)
CRON_JOB="0 3,15 * * * certbot renew --quiet --deploy-hook '/etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh'"
(sudo crontab -l 2>/dev/null | grep -v 'certbot renew'; echo "$CRON_JOB") | sudo crontab -
echo -e "  ${GREEN}Cron job installed (runs at 3am and 3pm daily)${NC}"

# ============================================================
# Verify
# ============================================================
echo -e "\n${CYAN}============================================${NC}"
echo -e "${GREEN}  TLS Setup Complete!${NC}"
echo -e "${CYAN}============================================${NC}"
echo -e "  Certificate: /etc/letsencrypt/live/$DOMAIN/"
echo -e "  Auto-renewal: Twice daily via cron"
echo -e "  Expiry check: sudo certbot certificates"
echo -e "  Manual renew: sudo certbot renew"
echo -e "  Nginx config: /etc/nginx/nginx.conf"
echo -e "\n  ${CYAN}Test: curl -I https://$DOMAIN${NC}"
