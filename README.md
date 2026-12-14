# Book Haven

Book Haven is a small online bookstore I made for a student project while learning the MERN stack. MERN stands for MongoDB, Express, React and Node.js.

People can browse books, create an account, add books to a wishlist or cart, and place orders.

## What I used

- React and Vite for the website
- Node.js and Express for the backend
- MongoDB to store books, users and orders
- JWT and Google Sign-In for login

## What the website can do

- Browse and search for books
- Create an account and sign in
- Sign in with Google (after setup)
- Add books to a cart or wishlist
- Place an order and check its status
- Pay with eSewa test mode or choose Cash on Delivery
- Send a message from the contact page

Some payment options need extra setup.

## What you need

- Node.js 18.17 or newer
- npm
- MongoDB on your computer or a MongoDB Atlas database

## How to run it

Open a terminal in the `Book-Haven-MERN` folder.

### 1. Install the packages

```bash
npm install
npm run install:all
```

### 2. Set up the backend

Copy the example environment file:

```powershell
Copy-Item backend\.env.example backend\.env
```

Open `backend/.env`. Set a long random value for `JWT_SECRET` and make sure `MONGODB_URI` points to your database. The example file also has an admin account, so change its password before using the project.

### 3. Set up the frontend

```powershell
Copy-Item frontend\.env.example frontend\.env
```

Google Sign-In is optional, so you can leave its setting empty if you are not using it.

### 4. Add the sample books

```bash
npm run seed
```

This adds the sample books and creates the admin account in the database.

### 5. Start the website

```bash
npm run dev
```

Open http://localhost:5173 in your browser. The backend runs at http://localhost:5000.

## Google Sign-In

Google Sign-In is optional. If you want to use it, create a **Web application OAuth client ID** in Google Cloud Console. Add `http://localhost:5173` as an authorized JavaScript origin, then put the same client ID in both files.

In `frontend/.env`:

```env
VITE_GOOGLE_CLIENT_ID=your-client-id
```

In `backend/.env`:

```env
GOOGLE_CLIENT_ID=your-client-id
```

Restart the frontend and backend after changing these files.

## Payments

The project is set up to use eSewa test mode. These are eSewa's test login details:

- Test ID: `9806800001`
- Password: `Nepal@123`
- OTP: `123456`

When eSewa is selected and **Pay Now** is clicked, the browser should go to eSewa's own sign-in/payment page. Book Haven does not ask for eSewa login details on its own pages.

Cash on Delivery is also available. Khalti, ConnectIPS and bank transfer need more settings in `backend/.env`. For real payments, I need merchant details from the payment provider and public HTTPS URLs for the website and backend.

### If the eSewa test page times out

The test payment page uses `rc-epay.esewa.com.np`. I can check if my network can reach it by running this in PowerShell:

```powershell
Test-NetConnection rc-epay.esewa.com.np -Port 443
```

If `TcpTestSucceeded` is `False`, I can try another network, like a mobile hotspot, and check my VPN, proxy or firewall. If it still does not connect on another network, the eSewa test gateway might be unavailable. I can try again later or contact eSewa support.

I should not change only the gateway URL to production while keeping the test product code and secret. For live payments, I need to set the production product code, secret key, form URL and status URL together in `backend/.env`, using the details from my merchant account. I need to restart the backend after changing them.

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the website and backend |
| `npm run seed` | Adds sample books and creates the admin account |
| `npm run build` | Builds the website |
| `npm test` | Runs the backend tests |

## Notes

- The contact page has a sample phone number (`9848XXXXXX`). I can replace it with a real one.
- Order tracking is updated manually. I have not connected a courier service.
- Admin actions are available through the backend API. There is no separate admin dashboard yet.

## About this project

I made Book Haven to practise building a full-stack website with the MERN stack.
