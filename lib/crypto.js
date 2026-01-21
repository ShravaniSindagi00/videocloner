import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-fallback-secret-key-32-chars!!'; // Must be 32 characters
const IV_LENGTH = 16; // For AES, this is always 16

// Using a deterministic IV for the username so it can be searched in the DB
// In a more secure setup, you'd use a random IV and a separate hash column for lookup.
const DETERMINISTIC_IV = Buffer.from('fixed-iv-16-byte').slice(0, 16);

export function encrypt(text) {
    if (!text) return text;
    const key = Buffer.alloc(32);
    const keySource = Buffer.from(ENCRYPTION_KEY);
    keySource.copy(key);
    
    const cipher = crypto.createCipheriv('aes-256-cbc', key, DETERMINISTIC_IV);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return encrypted.toString('hex');
}

export function decrypt(text) {
    if (!text) return text;
    
    // Check if it's a valid hex string and has a likely length for encrypted data
    // AES block size is 16 bytes, so hex should be multiples of 32 characters
    const isHex = /^[0-9a-fA-F]+$/.test(text);
    if (!isHex || text.length % 32 !== 0) {
        return text;
    }

    try {
        const encryptedText = Buffer.from(text, 'hex');
        const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY).slice(0, 32).fill(0, ENCRYPTION_KEY.length, 32), DETERMINISTIC_IV);
        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        return decrypted.toString();
    } catch (error) {
        // Only log if it's not a standard padding/length error which we expect for old data
        if (error.code !== 'ERR_OSSL_WRONG_FINAL_BLOCK_LENGTH' && error.code !== 'ERR_OSSL_BAD_DECRYPT') {
            console.error('Decryption failed:', error);
        }
        return text; 
    }
}
