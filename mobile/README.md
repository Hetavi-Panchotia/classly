# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Configure the backend URL (optional for local development)

   Set `EXPO_PUBLIC_API_URL` in `mobile/.env` to your deployed backend URL, for example:

   ```env
   EXPO_PUBLIC_API_URL=https://your-backend.example.com
   ```

   Leave it empty to use the automatic local development URL. Restart Expo after changing this value.

3. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## API Endpoints

The mobile app communicates with the backend via the following REST endpoints (all require an authenticated JWT token):

- **GET** `/api/subjects` – fetch the list of subjects for the logged‑in user.
- **POST** `/api/subjects` – create a new subject (`{ name: string }`).
- **PUT** `/api/subjects/:id` – update a subject (`{ name: string }`).
- **DELETE** `/api/subjects/:id` – delete a subject.

- **GET** `/api/assignments` – retrieve assignments.
- **POST** `/api/assignments` – create an assignment (`{ title, description, dueDate, subjectId }`).
- **PUT** `/api/assignments/:id` – update an assignment.
- **DELETE** `/api/assignments/:id` – delete an assignment.

- **GET** `/api/attendance` – list past attendance records.
- **POST** `/api/attendance/mark` – mark current attendance; body `{ latitude, longitude }`.

All requests use the shared Axios instance (`src/api/axios.js`) which automatically adds the `Authorization: Bearer <token>` header.

## Testing

The project uses **Jest** with `@testing-library/react-hooks` for hook testing.

1. Install dev dependencies (already in `package.json`):
   ```bash
   npm install --save-dev jest jest-expo @testing-library/react-native @testing-library/react-hooks
   ```
2. Run the test suite:
   ```bash
   npm test
   ```
3. Example test files are located under `__tests__/` (e.g., `hooks/useSubjects.test.js`).

The configuration lives in `jest.config.js` and includes the `jest-expo` preset, TypeScript support, and React Native transforms.
