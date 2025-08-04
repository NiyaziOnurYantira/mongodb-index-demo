const { MongoClient } = require('mongodb');
const faker = require('faker');

async function run() {
  const uri = 'mongodb://localhost:27017';
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db('index_demo');
    const users = db.collection('users');

    // clean
    await users.deleteMany({});

    // 1m fake user
    let bulk = [];
    for (let i = 0; i < 1_000_000; i++) {
      bulk.push({
        name: faker.name.firstName(),
        age: faker.datatype.number({ min: 18, max: 80 }),
        city: faker.address.city(),
      });

      if (bulk.length === 10000) {
        await users.insertMany(bulk);
        bulk = [];
      }
    }
    console.log('1M veri eklendi!');

    // Test query
    const query = { name: 'Ali', age: 30 };

    // ------------------------
    // 1. Scenario - No index
    // ------------------------
    console.time('No Index');
    let statsNoIndex = await users.find(query).explain('executionStats');
    console.timeEnd('No Index');
    console.log('No Index Stats:', statsNoIndex.executionStats);

    // ------------------------
    // 2. Scenario - Single index
    // ------------------------
    await users.createIndex({ name: 1 });
    await users.createIndex({ age: 1 });

    console.time('Separate Indexes');
    let statsSeparate = await users.find(query).explain('executionStats');
    console.timeEnd('Separate Indexes');
    console.log('Separate Indexes Stats:', statsSeparate.executionStats);

    // ------------------------
    // 3. Scenario - Compound index
    // ------------------------
    await users.dropIndexes();
    await users.createIndex({ name: 1, age: 1 });

    console.time('Compound Index');
    let statsCompound = await users.find(query).explain('executionStats');
    console.timeEnd('Compound Index');
    console.log('Compound Index Stats:', statsCompound.executionStats);
  } finally {
    await client.close();
  }
}

run().catch(console.error);
