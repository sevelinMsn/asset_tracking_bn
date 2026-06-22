export function getParam(req, name) {
    const value = req.params[name];
    return Array.isArray(value) ? value[0] : value;
}
