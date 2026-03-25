/**
 * ProductPlans model — CRUD operations for the ProductPlans DynamoDB table.
 * Stores plan configs, coverages, pricing, and MicroNsure combo data.
 */
const { PutCommand, ScanCommand, GetCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const { ddbDocClient } = require('../config/db');

const TABLE_NAME = process.env.PRODUCT_PLANS_TABLE_NAME || 'ProductPlans';

/**
 * Save or create a product plan
 */
async function savePlan(plan) {
    const params = {
        TableName: TABLE_NAME,
        Item: {
            ...plan,
            updatedAt: new Date().toISOString(),
        },
    };
    await ddbDocClient.send(new PutCommand(params));
    return plan;
}

/**
 * Get a single plan by planId
 */
async function getPlanById(planId) {
    const params = {
        TableName: TABLE_NAME,
        Key: { planId },
    };
    const result = await ddbDocClient.send(new GetCommand(params));
    return result.Item || null;
}

/**
 * Get all active plans (for frontend display)
 */
async function getActivePlans() {
    const params = {
        TableName: TABLE_NAME,
        FilterExpression: '#active = :active',
        ExpressionAttributeNames: { '#active': 'active' },
        ExpressionAttributeValues: { ':active': true },
    };
    const result = await ddbDocClient.send(new ScanCommand(params));
    const items = result.Items || [];
    // Sort by sortOrder
    items.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    return items;
}

/**
 * Get all plans (including inactive, for admin)
 */
async function getAllPlans() {
    const params = { TableName: TABLE_NAME };
    const result = await ddbDocClient.send(new ScanCommand(params));
    const items = result.Items || [];
    items.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    return items;
}

/**
 * Update a plan partially
 */
async function updatePlan(planId, updates) {
    const expressions = [];
    const names = {};
    const values = {};

    Object.entries(updates).forEach(([key, value]) => {
        const attrName = `#${key}`;
        const attrValue = `:${key}`;
        expressions.push(`${attrName} = ${attrValue}`);
        names[attrName] = key;
        values[attrValue] = value;
    });

    // Always update timestamp
    expressions.push('#updatedAt = :updatedAt');
    names['#updatedAt'] = 'updatedAt';
    values[':updatedAt'] = new Date().toISOString();

    const params = {
        TableName: TABLE_NAME,
        Key: { planId },
        UpdateExpression: `SET ${expressions.join(', ')}`,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ReturnValues: 'ALL_NEW',
    };
    const result = await ddbDocClient.send(new UpdateCommand(params));
    return result.Attributes;
}

/**
 * Delete a plan
 */
async function deletePlan(planId) {
    const params = {
        TableName: TABLE_NAME,
        Key: { planId },
    };
    await ddbDocClient.send(new DeleteCommand(params));
}

module.exports = {
    savePlan,
    getPlanById,
    getActivePlans,
    getAllPlans,
    updatePlan,
    deletePlan,
};
