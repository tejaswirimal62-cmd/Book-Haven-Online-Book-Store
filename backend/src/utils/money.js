export const rupees = (n) => `Rs. ${Number(n).toLocaleString("en-US")}`;
export const toPaisa = (npr) => Math.round(Number(npr) * 100);
