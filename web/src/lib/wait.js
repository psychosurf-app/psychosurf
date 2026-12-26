// How long until a new code can be sent, for the login screen (G-36 v2).

/** 42 -> "0:42", 125 -> "2:05" */
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

// The server allows one code a minute and 10 a day. A longer wait than a
// minute can only mean the daily limit.
export const isDailyLimit = (resendIn) => resendIn > 60;
