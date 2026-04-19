const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
    const baselineOfficers = [
        { id: "seed-mumbai-1", email: "officer@mumbai.police.gov.in", password: "password123", fullName: "Arjun Verma", name: "Arjun Verma", badgeNumber: "MH-MUM-4451", stationId: "Colaba Police Station", district: "Mumbai", role: "police", rank: "Inspector", status: "active", specialization: ["Homicide", "Cyber"], isSeeded: true },
        { id: "seed-pune-1", email: "officer@pune.police.gov.in", password: "password123", fullName: "Priya Sharma", name: "Priya Sharma", badgeNumber: "MH-PUN-8822", stationId: "Shivajinagar Police Station", district: "Pune", role: "police", rank: "Sub-Inspector", status: "active", specialization: ["Traffic", "Narcotics"], isSeeded: true },
        { id: "seed-thane-1", email: "officer@thane.police.gov.in", password: "password123", fullName: "Vikram Singh", name: "Vikram Singh", badgeNumber: "MH-THA-1199", stationId: "Thane City HQ", district: "Thane", role: "police", rank: "Senior Inspector", status: "active", specialization: ["Organized Crime", "Weapons"], isSeeded: true },
    ];

    for (const officer of baselineOfficers) {
        await prisma.police.upsert({
            where: { email: officer.email },
            update: { password: officer.password },
            create: officer
        });
        console.log(`Updated/Seeded ${officer.email}`);
    }

    // Also seed some test citizens
    const baselineCitizens = [
        { id: "seed-citizen-1", email: "citizen@mumbai.com", password: "password123", fullName: "Rahul Desai", phone: "9876543210", aadhar: "123412341234", district: "Mumbai", role: "citizen" }
    ];

    for (const c of baselineCitizens) {
        await prisma.citizen.upsert({
            where: { email: c.email },
            update: { password: c.password },
            create: c
        });
        console.log(`Updated/Seeded ${c.email}`);
    }
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });
