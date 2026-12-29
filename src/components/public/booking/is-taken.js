/** Someone else got there first, so the visitor picks again. */
export const isTaken = (message) => /just gone|was taken/.test(message);
