const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
    try {
        const token = req.header('Authorization').replace('Bearer ', '');
        const decoded = jwt.verify(token, 'roxiler_secret_key');
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).send({ error: 'Please authenticate.' });
    }
};

const authAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).send({ error: 'Access denied.' });
    }
    next();
};

const authNormal = (req, res, next) => {
    if (req.user.role !== 'normal') {
        return res.status(403).send({ error: 'Access denied.' });
    }
    next();
};

const authStoreOwner = (req, res, next) => {
    if (req.user.role !== 'store_owner') {
        return res.status(403).send({ error: 'Access denied.' });
    }
    next();
};

const optionalAuth = (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        if (token) {
            const decoded = jwt.verify(token, 'roxiler_secret_key');
            req.user = decoded;
        }
    } catch (error) {
        // Proceed without setting req.user if token is invalid or absent
    }
    next();
};

module.exports = { auth, authAdmin, authNormal, authStoreOwner, optionalAuth };