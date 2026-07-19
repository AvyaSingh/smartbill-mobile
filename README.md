# SmartBill Mobile

Expo React Native client for Android/iOS phones and tablets. It connects to the existing `smartbill-api` OTP authentication endpoints.

## Run

1. For local development, leave `EXPO_PUBLIC_API_URL` unset so the app can use the Expo development host automatically.
2. Start the Spring Boot API on port `8085`.
3. Run `npm start`, then open the app with Expo Go or an emulator.

The API always uses port `8085`; port `8081` belongs to Expo/Metro and is not the backend API. An Android emulator falls back to `http://10.0.2.2:8085`. A physical phone/tablet and computer must be on the same network. Set `EXPO_PUBLIC_API_URL` only when automatic detection is unsuitable or when using a hosted API.

When backend `app.otp.log-to-console=true`, the OTP request response includes `developmentOtp` and the verification screen shows a tap-to-fill development OTP card. Production config defaults this flag to `false`, so the OTP is never returned to the app.

Authentication tokens are stored in the device's encrypted SecureStore. The backend remains responsible for the 30-day JWT expiry and subscription access enforcement.
