import bcrypt from "bcrypt";
import pkg from "../generated/prisma/index.js";

const { PrismaClient } = pkg;

const prisma = new PrismaClient();

// Development-only sample password. Change or remove this seed before production use.
const SAMPLE_PASSWORD = "Driver@123";

const SAMPLE_DRIVERS = [
    {
        name: "Ram Driver",
        phone: "9800000001",
        vehicle_type: "bike",
        vehicle_name: "Honda Shine",
        location: JSON.stringify({ name: "Kathmandu", lat: 27.7172, lon: 85.324 }),
    },
    {
        name: "Shyam Driver",
        phone: "9800000002",
        vehicle_type: "van",
        vehicle_name: "Tata Ace",
        location: JSON.stringify({ name: "Lalitpur", lat: 27.6644, lon: 85.3188 }),
    },
    {
        name: "Hari Driver",
        phone: "9800000003",
        vehicle_type: "scooter",
        vehicle_name: "TVS Jupiter",
        location: JSON.stringify({ name: "Bhaktapur", lat: 27.6710, lon: 85.4298 }),
    },
];

async function main() {
    const password_hash = await bcrypt.hash(SAMPLE_PASSWORD, 12);

    for (const driver of SAMPLE_DRIVERS) {
        await prisma.driver.upsert({
            where: { phone: driver.phone },
            update: {},
            create: {
                ...driver,
                password_hash,
                status: "idle",
                active: true,
            },
        });
    }

    console.log(`Seeded ${SAMPLE_DRIVERS.length} sample drivers.`);
    console.log(`Development password: ${SAMPLE_PASSWORD}`);
}

main()
    .catch((error) => {
        console.error(error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
