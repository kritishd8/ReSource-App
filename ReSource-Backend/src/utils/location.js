/**
 * Parses a location JSON string
 * Returns an object: { name, lat, lng }
 */
export function parseLocation(locationString) {
    try {
        const obj = JSON.parse(locationString);
        return {
            name: obj.name,
            lat: parseFloat(obj.lat),
            lng: parseFloat(obj.lon ?? obj.lng) // support both 'lon' and 'lng' keys
        };
    } catch (err) {
        console.error("Failed to parse location JSON:", err);
        return { name: "", lat: 0, lng: 0 };
    }
}

/**
 * Calculates the distance between two coordinates using Haversine formula
 * Returns distance in kilometers
 */
export function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371; //? Radius of the earth in km

    //? Radians = another way of measuring angles, its like if degree is 3D, radian is like 2D
    //? Gives how much movement is required up or down on earth and how much left or right on earth to reach our point
    //? Converting lat and long degrees into radians (180 degree = 1 pi radians, 360 degree = 2 pi radians)

    const dLat = ((lat2 - lat1) * Math.PI) / 180; //? gives: how far is driver from pickup point (N/S) in degrees (2 pi/360 = pi/180)
    const dLon = ((lon2 - lon1) * Math.PI) / 180; //? gives: how far is driver from pickup point (E/W) in degrees (2 pi/360 = pi/180)

    //? a = curvature between pickup and driver
    //? if i have to travel x distance, sin(x) gives me vertical portion of the distance, cos(x) gives me horizontal portion
    
    //? dlat/2 or dLon/2 because haversine is for small distances, assumes that calculating half angle is the same as full angle. also prevents extremely large numbers

    //? cos gives how wide is the earth at a given latitude compared to the equator
    //? at equator (i.e. 0), cos(0) = 1
    //? at poles (i.e. 90), cos(90) = 0
    //? at our custom lat cos will be between 1 and 0, 1 is max curvature, 0 is min curvature

    const a =
        Math.sin(dLat / 2) ** 2 + //? north -> south curvature 

        //? east -> west curvature, a simple sin of dLon isn't enough because latitude changes with longitude
        //? 1deg of movement in longitude at poles is not the same in km distance as 1deg of movement in longitude at the equator

        Math.cos((lat1 * Math.PI) / 180) * //? cos of latitude 1
        Math.cos((lat2 * Math.PI) / 180) * //? cos of latitude 2
        Math.sin(dLon / 2) ** 2; //? east -> west curvature

        //? ^^ basically: how curved is east -> west movement adjusted for how wide the earth is at two given points
        //? in other words north -> south curvature gives a straight vertical line, east -> west makes that straight line a diagonal


    //? a contains curvature in square
    //? asin = inverse of sin -> if sin(x) = value, what is x. 
        //? so if sin gives the difference in curvature between two angles, asin gives the difference in angle between two curvatures
    //? 2 * because haversine halves the angles
    return 2 * R * Math.asin(Math.sqrt(a)); //? R * asin gives the radians dfference between two points. 2 to reverse the halving
}