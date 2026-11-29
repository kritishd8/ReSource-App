import { parseLocation, haversine } from "./location.js";

const getVehicleCapacity = (vehicleType) => {
    const capacities = {
        cycle: 50,      // 50kg max
        bike: 100,      // 100kg max  
        scooter: 150,   // 150kg max
        van: 250        // 250kg max
    };
    return capacities[vehicleType] || 0;
};

export function buildDriverQueue(drivers, pickupLocation, listing) {
    const pickupLoc = parseLocation(pickupLocation);

    // Attach distance
    const driversWithDistance = drivers
        .map(driver => {
            const driverLoc = parseLocation(driver.location);
            const distance = haversine(
                driverLoc.lat,
                driverLoc.lng,
                pickupLoc.lat,
                pickupLoc.lng
            );
            return { ...driver, distance };
        })
        .filter(d => d.distance <= 15); // max 15km radius

    // Filter by weight capacity
    const weight = listing.quantity; // in kgs
    const capableDrivers = driversWithDistance.filter(d => 
        getVehicleCapacity(d.vehicle_type) >= weight
    );

    // Split into bands
    const band1 = capableDrivers.filter(d => d.distance <= 2);
    const band2 = capableDrivers.filter(d => d.distance > 2 && d.distance <= 5);
    const band3 = capableDrivers.filter(d => d.distance > 5 && d.distance <= 15);

    // Sort each band by vehicle priority + nearest first
    const sortByDistance = (a, b) => a.distance - b.distance;

    const groupByVehicle = (list, priorityOrder) => {
        const grouped = [];
        for (const type of priorityOrder) {
            grouped.push(
                ...list
                    .filter(d => d.vehicle_type === type)
                    .sort(sortByDistance)
            );
        }
        return grouped;
    };

    // PRIORITIES - realistic for loaded vehicles
    // Close range (0-2km): cycles/bikes can handle short distances with load
    const band1Ordered = groupByVehicle(band1, ["cycle", "bike", "scooter", "van"]);
    // Mid range (2-5km): bikes/scooters more practical with load
    const band2Ordered = groupByVehicle(band2, ["bike", "scooter", "van", "cycle"]);
    // Long range (5-15km): vans essential for distance + heavy loads
    const band3Ordered = groupByVehicle(band3, ["van", "scooter", "bike", "cycle"]);

    return [...band1Ordered, ...band2Ordered, ...band3Ordered];
}
