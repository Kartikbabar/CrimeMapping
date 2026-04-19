const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const prisma = new PrismaClient();

async function generate() {
  console.log("Reading state-wide database for auth export...");
  
  // Fetch all seeded officers and citizens
  const officers = await prisma.police.findMany({ where: { isSeeded: true } });
  const citizens = await prisma.citizen.findMany();
  
  console.log(`Found ${officers.length} officers and ${citizens.length} citizens in database.`);

  const authRecords = [
    ...officers.map(o => ({
      localId: o.id,
      email: o.email,
      password: "Police@123", // Matching your requested seed password
      displayName: o.fullName,
      emailVerified: true
    })),
    ...citizens.map(c => ({
      localId: c.id,
      email: c.email,
      password: "Citizen@123",
      displayName: c.fullName,
      emailVerified: true
    }))
  ];

  const exportPath = 'firebase-auth-export.json';
  fs.writeFileSync(exportPath, JSON.stringify({ users: authRecords }, null, 2));
  
  console.log(`\n\n✅ SUCCESS: Exported ${authRecords.length} users to ${exportPath}`);
  console.log(`\nTo import these users to your Firebase project, run:`);
  console.log(`\x1b[32mfirebase auth:import ${exportPath}\x1b[0m`);
}

generate()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
