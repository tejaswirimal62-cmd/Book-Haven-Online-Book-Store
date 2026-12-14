import dotenv from "dotenv";
dotenv.config();

const num = (v, d) => (v === undefined || v === "" || Number.isNaN(Number(v)) ? d : Number(v));
const bool = (v, d = false) => (v === undefined || v === "" ? d : String(v).toLowerCase() === "true");

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  port: num(process.env.PORT, 5000),
  frontendUrl: (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, ""),
  backendUrl: (process.env.BACKEND_URL || "http://localhost:5000").replace(/\/$/, ""),
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/book-haven",

  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",

  admin: {
    name: process.env.ADMIN_NAME || "Book Haven Admin",
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  },

  store: {
    freeDeliveryAbove: num(process.env.FREE_DELIVERY_ABOVE, 2000),
    deliveryFee: num(process.env.DELIVERY_FEE, 150),
  },

  esewa: {
    productCode: process.env.ESEWA_PRODUCT_CODE || "EPAYTEST",
    secretKey: process.env.ESEWA_SECRET_KEY || "8gBm/:&EnhH.1/q",
    formUrl: process.env.ESEWA_FORM_URL || "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
    statusUrl: process.env.ESEWA_STATUS_URL || "https://rc.esewa.com.np/api/epay/transaction/status/",
  },

  khalti: {
    secretKey: process.env.KHALTI_SECRET_KEY,
    baseUrl: (process.env.KHALTI_BASE_URL || "https://dev.khalti.com/api/v2").replace(/\/$/, ""),
  },

  connectips: {
    merchantId: process.env.CONNECTIPS_MERCHANT_ID,
    appId: process.env.CONNECTIPS_APP_ID,
    appName: process.env.CONNECTIPS_APP_NAME || "Book Haven",
    apiUsername: process.env.CONNECTIPS_API_USERNAME,
    apiPassword: process.env.CONNECTIPS_API_PASSWORD,
    privateKeyPath: process.env.CONNECTIPS_PRIVATE_KEY_PATH || "./certs/connectips-private.pem",
    gatewayUrl:
      process.env.CONNECTIPS_GATEWAY_URL || "https://uat.connectips.com:7443/connectipswebgw/loginpage",
    validateUrl:
      process.env.CONNECTIPS_VALIDATE_URL ||
      "https://uat.connectips.com:7443/connectipswebws/api/creditor/validatetxn",
  },

  bank: {
    name: process.env.BANK_NAME || "",
    accountName: process.env.BANK_ACCOUNT_NAME || "",
    accountNumber: process.env.BANK_ACCOUNT_NUMBER || "",
    branch: process.env.BANK_BRANCH || "",
  },

  notify: {
    ownerPhone: process.env.NOTIFY_PHONE || "9763946506",
    ownerEmail: process.env.NOTIFY_EMAIL || "",
    customer: bool(process.env.NOTIFY_CUSTOMER, true),
    channel: (process.env.NOTIFY_CHANNEL || "email").toLowerCase(),
    gmailUser: process.env.GMAIL_USER || "",
    gmailAppPassword: process.env.GMAIL_APP_PASSWORD || "",
    smsProvider: (process.env.SMS_PROVIDER || "sparrow").toLowerCase(),
    whatsappProvider: (process.env.WHATSAPP_PROVIDER || "cloud").toLowerCase(),
    sparrowToken: process.env.SPARROW_TOKEN,
    sparrowIdentity: process.env.SPARROW_IDENTITY,
    aakashToken: process.env.AAKASH_AUTH_TOKEN,
    waToken: process.env.WHATSAPP_CLOUD_TOKEN,
    waPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    waTemplate: process.env.WHATSAPP_TEMPLATE_NAME || "order_update",
    waTemplateLang: process.env.WHATSAPP_TEMPLATE_LANG || "en",
    twilioSid: process.env.TWILIO_ACCOUNT_SID,
    twilioToken: process.env.TWILIO_AUTH_TOKEN,
    twilioSmsFrom: process.env.TWILIO_SMS_FROM,
    twilioWhatsappFrom: process.env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886",
  },
};

export function assertRequiredEnv() {
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    throw new Error("JWT_SECRET is missing or too short. Set a long random value in backend/.env");
  }
}

export default env;
