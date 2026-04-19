const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixPoints() {
  console.log("--- GEO-RECON: Fixing Floating Datapoints ---");
  
  // Target: Mumbai FIRs that are seeded and too far west (in the sea)
  const seaFirs = await prisma.fir.findMany({
    where: {
      district: 'Mumbai',
      isSeeded: true,
      OR: [
        { coordinatesLng: { lt: 72.825 } },
        { coordinatesLng: { gt: 72.86 } }
      ]
    }
  });

  console.log(`Found ${seaFirs.length} points at sea. Relocating to land...`);

  let count = 0;
  for (const fir of seaFirs) {
    // Relocate to a safer longitude in the Colaba/Mazagon belt
    const newLng = 72.835 + (Math.random() * 0.02); 
    await prisma.fir.update({
      where: { id: fir.id },
      data: { coordinatesLng: newLng }
    });
    count++;
  }

  console.log(`Successfully relocated ${count} tactical markers to land.`);
  console.log("--- MISSION COMPLETE ---");
}

fixPoints()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
