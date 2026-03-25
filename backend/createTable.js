/**
 * Script to create DynamoDB tables and seed product plans.
 * Run with: node backend/createTable.js
 *
 * Usage:
 *   pnpm run create-table          — creates tables + seeds plans
 *   pnpm run create-table -- --seed-only  — only seeds plans (tables already exist)
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { CreateTableCommand, ListTablesCommand, DescribeTableCommand } = require('@aws-sdk/client-dynamodb');
const { client, ddbDocClient } = require('./config/db');
const { PutCommand } = require('@aws-sdk/lib-dynamodb');

const POLICIES_TABLE = process.env.DYNAMODB_TABLE_NAME || 'Policies';
const PLANS_TABLE = process.env.PRODUCT_PLANS_TABLE_NAME || 'ProductPlans';

// ─── Table Definitions ─────────────────────────────────────────────
const tables = [
    {
        TableName: POLICIES_TABLE,
        KeySchema: [{ AttributeName: 'policyId', KeyType: 'HASH' }],
        AttributeDefinitions: [{ AttributeName: 'policyId', AttributeType: 'S' }],
        BillingMode: 'PAY_PER_REQUEST',
    },
    {
        TableName: PLANS_TABLE,
        KeySchema: [{ AttributeName: 'planId', KeyType: 'HASH' }],
        AttributeDefinitions: [{ AttributeName: 'planId', AttributeType: 'S' }],
        BillingMode: 'PAY_PER_REQUEST',
    },
];

// ─── Seed Data: Product Plans ──────────────────────────────────────
const seedPlans = [
    {
        planId: 'student-shield',
        planName: 'Student Shield',
        price: 999,
        priceInPaise: 99900,
        currency: 'INR',
        period: 'year',
        ageRange: { min: 18, max: 65 },
        popular: true,
        active: true,
        sortOrder: 1,
        descriptions: [
            'Covers income loss due to Accidental Hospitalisation, Disability, Accidental Death, Dismemberment, Daily cash in case of Hospitalisation and Funeral expenses.',
            'Wellness Cover',
        ],
        coverages: [
            { title: 'Wellness Cover', value: 'Included', details: ['60 free consultations', 'Second opinion', 'Surgery care assistance', 'Post hospitalisation support', 'Best price medicine home delivery', 'Free annual health checkup'] },
            { title: 'Hospital Daily Cash', value: '₹2,000/day', details: ['₹2,000 per day and ICU double benefit ₹4,000 per day for a max of 30 days'] },
            { title: 'Accidental Hospitalisation', value: '₹10,000', details: ['₹10,000'] },
            { title: 'Accidental Death', value: '₹10,00,000', details: ['₹10,00,000'] },
            { title: 'Accidental Disability', value: 'Up to 100%', details: ['Upto 100% of Accidental Death based on type of Disability'] },
            { title: 'Accidental Dismemberment', value: 'Up to 100%', details: ['Upto 100% of Accidental Death based on type of Dismemberment'] },
            { title: 'Funeral Expenses', value: '₹10,000', details: ['₹10,000'] },
            { title: 'Death By All Means', value: 'Not Applicable', details: ['Not Applicable'] },
        ],
        micronsure: {
            planCode: '', // Get from MicroNsure
            empCode: '',  // Get from MicroNsure
            comboData: [
                // Each sub-product in the combo — fill PlanUniqueCode from MicroNsure
                // { PlanUniqueCode: 'XXXX-XXXXX-XXXXX', SumAssured: 1000000, PolicyTerm: '12', LoanAmount: '0', LoanTenure: '0', EMIValue: null },
            ],
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    },
    {
        planId: 'student-shield-plus',
        planName: 'Student Shield Plus',
        price: 1999,
        priceInPaise: 199900,
        currency: 'INR',
        period: 'year',
        ageRange: { min: 40, max: 60 },
        popular: false,
        active: true,
        sortOrder: 2,
        descriptions: [
            'Covers income loss due to Accidental Hospitalisation, Disability, Accidental Death, Dismemberment, Daily cash in case of Hospitalisation and Funeral expenses.',
            'Wellness cover and also covers income loss due to Death by any means.',
        ],
        coverages: [
            { title: 'Wellness Cover', value: 'Included', details: ['60 free consultations', 'Second opinion', 'Surgery care assistance', 'Post hospitalisation support', 'Best price medicine home delivery', 'Free annual health checkup'] },
            { title: 'Hospital Daily Cash', value: '₹2,000/day', details: ['₹2,000 per day and ICU double benefit ₹4,000 per day for a max of 30 days'] },
            { title: 'Accidental Hospitalisation', value: '₹10,000', details: ['₹10,000'] },
            { title: 'Accidental Death', value: '₹13,00,000', details: ['₹13,00,000'] },
            { title: 'Accidental Disability', value: 'Up to 100%', details: ['Upto 100% of Accidental Death based on type of Disability'] },
            { title: 'Accidental Dismemberment', value: 'Up to 100%', details: ['Upto 100% of Accidental Death based on type of Dismemberment'] },
            { title: 'Funeral Expenses', value: '₹10,000', details: ['₹10,000'] },
            { title: 'Death By All Means', value: '₹3,00,000', details: ['₹3,00,000'] },
        ],
        micronsure: {
            planCode: '', // Get from MicroNsure
            empCode: '',  // Get from MicroNsure
            comboData: [
                // Each sub-product in the combo — fill PlanUniqueCode from MicroNsure
                // { PlanUniqueCode: 'XXXX-XXXXX-XXXXX', SumAssured: 1300000, PolicyTerm: '12', LoanAmount: '0', LoanTenure: '0', EMIValue: null },
            ],
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    },
];

// ─── Helper Functions ──────────────────────────────────────────────
async function tableExists(tableName) {
    try {
        await client.send(new DescribeTableCommand({ TableName: tableName }));
        return true;
    } catch (err) {
        if (err.name === 'ResourceNotFoundException') return false;
        throw err;
    }
}

async function createTables() {
    console.log('\n📦 Creating DynamoDB tables...\n');

    for (const tableParams of tables) {
        const exists = await tableExists(tableParams.TableName);
        if (exists) {
            console.log(`  ⏭️  Table "${tableParams.TableName}" already exists — skipping`);
        } else {
            await client.send(new CreateTableCommand(tableParams));
            console.log(`  ✅ Table "${tableParams.TableName}" created`);
        }
    }
}

async function seedPlansData() {
    console.log('\n🌱 Seeding product plans...\n');

    for (const plan of seedPlans) {
        await ddbDocClient.send(new PutCommand({
            TableName: PLANS_TABLE,
            Item: plan,
        }));
        console.log(`  ✅ Plan "${plan.planId}" (${plan.planName}) — ₹${plan.price}/${plan.period}`);
    }
}

// ─── Main ──────────────────────────────────────────────────────────
async function main() {
    const seedOnly = process.argv.includes('--seed-only');

    console.log(`\n🔗 DynamoDB endpoint: ${process.env.DYNAMODB_ENDPOINT || 'AWS Cloud'}`);
    console.log(`   Region: ${process.env.AWS_REGION || 'us-east-1'}`);

    try {
        if (!seedOnly) {
            await createTables();
        }
        await seedPlansData();
        console.log('\n🎉 Done!\n');
    } catch (err) {
        console.error('\n❌ Error:', err.message);
        if (err.message.includes('ECONNREFUSED')) {
            console.error('   → Is DynamoDB Local running? Start it with: docker run -p 8000:8000 amazon/dynamodb-local');
        }
        process.exit(1);
    }
}

main();
