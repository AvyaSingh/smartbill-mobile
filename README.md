# SmartBill Mobile

Expo React Native client for Android/iOS phones and tablets. It connects to the existing `smartbill-api` OTP authentication endpoints.

## Run

1. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`.
2. Start the Spring Boot API on port `8081`.
3. Run `npm start`, then open the app with Expo Go or an emulator.

Android Emulator can use `http://10.0.2.2:8081`. A physical phone/tablet must use the computer's LAN IP and both devices must be on the same network.

When backend `app.otp.log-to-console=true`, the OTP request response includes `developmentOtp` and the verification screen shows a tap-to-fill development OTP card. Production config defaults this flag to `false`, so the OTP is never returned to the app.

Authentication tokens are stored in the device's encrypted SecureStore. The backend remains responsible for the 30-day JWT expiry and subscription access enforcement.
