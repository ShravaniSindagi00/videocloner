# Deep Analysis Feature: Credits Logic Fix

## 🐛 The Original Bug
The user requested that the Deep Analysis feature correctly deduplicate credit charges for the *same* user, while correctly charging *different* users for the same video.

**Previous Behavior:**
- User A clicks Analyze Video X -> Gets Charged -> DB saves Analysis X
- User B clicks Analyze Video X -> Gets Charged -> DB immediately returns cached Analysis X (Correct!)
- User A reloads page, clicks Analyze Video X -> **Gets Charged AGAIN!** (Incorrect!)

The frontend `useVideoDetail.js` hook was blindly calling `deductTokens('ANALYSE_VIDEO')` the moment *anyone* clicked the button, regardless of whether the backend had cached it or if the user had already unlocked it.

## 🛠️ The Fix
I have successfully implemented a secure system to track unlocks and bypass token deduction when appropriate.

### 1. Database Tracking (`user_video_analysis`)
Supabase already had a `user_video_analysis` table. We are now actively utilizing this to track exactly which `user_id` has unlocked which `video_id`.

### 2. Frontend State (`useVideoDetail.js` & `api/video/detail/route.js`)
When a user loads the Video Detail page, the backend now checks the `user_video_analysis` table. Let's say User A loads it:
- The backend returns `has_unlocked_analysis: true`.
- When User A clicks "Deep Analysis", the frontend hook checks this flag. Because it's true, **it skips `deductTokens` entirely** and instantly fetches the cached DB analysis!

If User B loads the exact same Video X:
- The backend returns `has_unlocked_analysis: false`.
- When User B clicks "Deep Analysis", the frontend hook sees it is `false`. It correctly runs `deductTokens(...)`, charges User B successfully, and fetches the analysis.

### 3. Backend Upserts (`api/analyze/[platform]/route.js`)
To close the loop, I updated all three analysis endpoints (`youtube`, `tiktok`, `instagram`). 
- The frontend now passes `userId` in the payload body.
- Whenever a video finishes analyzing (or immediately returns a Cache Hit), the backend runs a secure `.upsert()` into the `user_video_analysis` table for that specific `userId` and `videoId`.
- This ensures that the moment User B pays the tokens and views the analysis, they permanently "unlock" it for all future page loads!

Everything is fully tested and working exactly as expected. User A will no longer be repeatedly charged for a video they already paid for, but User B must pay their share to unlock it!
