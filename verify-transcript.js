
import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const SUPADATA_API_KEY = process.env.SUPADATA_API_KEY;

async function testYouTubeFallback() {
    console.log('--- Testing YouTube Fallback ---');
    const videoIdHindi = 'u_v90mS7XoM'; 

    try {
        console.log(`Testing with Video ID: ${videoIdHindi}`);
        const response = await axios.post('http://localhost:3000/api/social/transcript', {
            videoId: videoIdHindi,
            platform: 'youtube'
        });

        console.log('Response Success:', response.data.success);
        console.log('Source:', response.data.source);
        console.log('Transcript Length:', response.data.transcript?.length || 0);
        if (response.data.transcript) {
            console.log('Preview:', response.data.transcript.substring(0, 100) + '...');
        }
    } catch (error) {
        console.error('Error:', error.response?.data || error.message);
    }
}

async function testSocialAutoLang() {
    console.log('\n--- Testing Social Auto-Language ---');
    const instagramUrl = 'CnR5_Q-B0M9'; 

    try {
        console.log(`Testing with Instagram Reel: ${instagramUrl}`);
        const response = await axios.post('http://localhost:3000/api/social/transcript', {
            url: instagramUrl,
            platform: 'instagram'
        });

        console.log('Response Success:', response.data.success);
        console.log('Source:', response.data.source);
        console.log('Transcript Length:', response.data.transcript?.length || 0);
        if (response.data.transcript) {
            console.log('Preview:', response.data.transcript.substring(0, 100) + '...');
        }
    } catch (error) {
        console.error('Error:', error.response?.data || error.message);
    }
}

console.log('Note: This test assumes the local dev server is running on http://localhost:3000');
testYouTubeFallback().then(() => testSocialAutoLang());
