import boto3, json

client = boto3.client("bedrock-runtime", region_name="eu-north-1")

payload = {
    "inputText": "Hello Claude Sonnet via inference profile.",
    "maxTokens": 200
}

response = client.invoke_model(
    modelId="arn:aws:bedrock:eu-north-1:465900306879:inference-profile/eu.anthropic.claude-sonnet-4-5-20250929-v1:0",
    body=json.dumps(payload)
)

print(response['body'].read().decode())
