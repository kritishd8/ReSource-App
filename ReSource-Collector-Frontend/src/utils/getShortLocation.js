export default function getShortLocation(location) {
    const shortLoc = JSON.parse(location).name.split(',')[0] + ", " + JSON.parse(location).name.split(',')[1];
    return shortLoc;
}