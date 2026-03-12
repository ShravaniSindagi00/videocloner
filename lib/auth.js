import { SignJWT, jwtVerify } from 'jose';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-change-this-in-prod';
const key = new TextEncoder().encode(JWT_SECRET);

export async function signToken(payload) {
    return await new SignJWT(payload)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('7d')
        .sign(key);
}

/**
 * Create a session JWT for a user, embedding basic profile info.
 * This makes it easy to access user details without extra DB queries.
 */
export async function signUserToken(user, decryptedUsername) {
    const payload = {
        sub: user.id,
        id: user.id,
        username: decryptedUsername,
        emailVerified: user.email_verified ?? false,
        firstName: user.first_name || null,
        lastName: user.last_name || null,
        fullName: user.fullname || null,
    };
    return await signToken(payload);
}

export async function verifyToken(token) {
    try {
        const { payload } = await jwtVerify(token, key, {
            algorithms: ['HS256'],
        });
        return payload;
    } catch (error) {
        return null;
    }
}

// For environments that import CommonJS/interop default objects
export default {
    signToken,
    signUserToken,
    verifyToken,
};
