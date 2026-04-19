const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function verify() {
  const officers = await prisma.police.count();
  const citizens = await prisma.citizen.count();
  const firs = await prisma.fir.count();
  const patrols = await prisma.patrol.count();
  const interStation = await prisma.fir.count({ where: { isShared: true } });

  console.log(`Verification Results:`);
  console.log(`Total Police Officers: ${officers}`);
  console.log(`Total Citizens: ${citizens}`);
  console.log(`Total FIRs: ${firs}`);
  console.log(`Total Patrols: ${patrols}`);
  console.log(`Inter-Station Nexus Cases: ${interStation}`);
}

verify()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
