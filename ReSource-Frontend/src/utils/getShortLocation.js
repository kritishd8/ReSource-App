export default function getShortLocation(location) {
    try {
        const shortLoc = JSON.parse(location).name.split(',')[0] + ", " + JSON.parse(location).name.split(',')[1];
        return shortLoc;
    } catch {
        return location;
    }
}