import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding geofence nodes...');

  const geofences = [
    {
      name: 'Navi Mumbai HQ',
      latitude: 19.0330,
      longitude: 73.0297,
      radius: 500,
    },
    {
      name: 'Delhi Regional Hub',
      latitude: 28.6139,
      longitude: 77.2090,
      radius: 500,
    },
    {
      name: 'Kochi Operations Center',
      latitude: 9.9312,
      longitude: 76.2673,
      radius: 500,
    },
  ];

  await prisma.geofence.deleteMany({});
  await prisma.geofence.createMany({
    data: geofences,
  });

  console.log('Geofence nodes seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
