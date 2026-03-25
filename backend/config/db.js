/**
 * Shared DynamoDB client configuration.
 * Supports DynamoDB Local (via DYNAMODB_ENDPOINT) and AWS cloud.
 */
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient } = require('@aws-sdk/lib-dynamodb');

const clientConfig = {
    region: process.env.AWS_REGION || 'us-east-1',
};

// When DYNAMODB_ENDPOINT is set, connect to DynamoDB Local
if (process.env.DYNAMODB_ENDPOINT) {
    clientConfig.endpoint = process.env.DYNAMODB_ENDPOINT;
    clientConfig.credentials = {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'local',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'local',
    };
}

const client = new DynamoDBClient(clientConfig);
const ddbDocClient = DynamoDBDocumentClient.from(client);

module.exports = { client, ddbDocClient };
