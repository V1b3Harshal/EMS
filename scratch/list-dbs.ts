import { MongoClient } from 'mongodb';

const url = 'mongodb+srv://psitech:Psitech123@pms.ijqbdmu.mongodb.net/';

async function main() {
  const client = new MongoClient(url);
  try {
    await client.connect();
    console.log("Connected to MongoDB Atlas Cluster");
    const dbs = await client.db().admin().listDatabases();
    console.log("Databases in cluster:");
    console.log(JSON.stringify(dbs, null, 2));
  } catch (error) {
    console.error("Error listing databases:", error);
  } finally {
    await client.close();
  }
}

main();
