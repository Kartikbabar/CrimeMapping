const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const districtCoords = {
    "Mumbai": { lat: 19.0760, lng: 72.8777 },
    "Pune": { lat: 18.5204, lng: 73.8567 },
    "Thane": { lat: 19.2183, lng: 72.9781 }
};

async function main() {
    console.log("Backfilling coordinates for FIRs...");

    const firs = await prisma.fir.findMany();
    for (const fir of firs) {
        let lat = null;
        let lng = null;

        // Slight randomization around district center
        const center = districtCoords[fir.district];
        if (center) {
            lat = center.lat + (Math.random() - 0.5) * 0.05;
            lng = center.lng + (Math.random() - 0.5) * 0.05;
        } else {
            lat = 19.0760;
            lng = 72.8777;
        }

        await prisma.fir.update({
            where: { id: fir.id },
            data: { coordinatesLat: lat, coordinatesLng: lng }
        });
    }

    console.log("Coordinates backfilled.");
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });
