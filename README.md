# Puzzle Game

A mobile jigsaw puzzle game built with React Native and Expo. Pick a photo from your gallery, choose a difficulty level, and arrange the pieces on the board to complete the puzzle.

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Expo Go](https://expo.dev/go) app installed on your Android device (available on Google Play)

## Getting Started

```bash
# Install dependencies
npm install

# Start the Expo development server
npm start
```

This opens the Expo CLI in your terminal. Scan the QR code with the Expo Go app on your Android device to launch the app.

### Other run scripts

| Command               | Description                         |
| --------------------- | ----------------------------------- |
| `npm start`           | Start Expo dev server               |
| `npm run start:clear` | Start with cache cleared            |
| `npm run android`     | Start and open on Android device    |
| `npm run ios`         | Start and open on iOS simulator     |
| `npm run web`         | Start and open in a web browser     |
| `npm test`            | Run Jest tests                      |
| `npm run db:generate` | Generate Drizzle migrations         |

## Tech Stack

| Category          | Technology                                                  |
| ----------------- | ----------------------------------------------------------- |
| Framework         | React Native (Expo SDK 54, managed workflow)                |
| Language          | TypeScript                                                  |
| Navigation        | `@react-navigation/native` + `@react-navigation/native-stack` |
| Database          | `expo-sqlite` + `drizzle-orm`                               |
| Image picking     | `expo-image-picker`                                         |
| Image processing  | `expo-image-manipulator`                                    |
| Animations        | `react-native-reanimated`                                   |
| UI gradients      | `expo-linear-gradient`                                      |
| Icons             | `@expo/vector-icons`                                        |
| Toasts            | `react-native-toast-message`                                |
| Audio             | `expo-audio`                                                |
| Video             | `expo-video`                                                |
| File system       | `expo-file-system`                                          |
| Picker/dropdown   | `@react-native-picker/picker`                               |

## Architecture

The app follows the **MVVM** (Model-View-ViewModel) pattern:

- **Model** -- SQLite database accessed via Drizzle ORM through repository classes
- **ViewModel** -- Custom React hooks (`useHomeViewModel`, `useGameViewModel`, etc.) that own screen state and business logic
- **View** -- Screens and reusable components that consume ViewModels

## Database

SQLite database with 5 tables and 4 foreign-key relationships:

| Table              | Description                                       |
| ------------------ | ------------------------------------------------- |
| `difficulty_levels`| Seeded grid sizes (3x3 through 6x6)              |
| `image_library`   | User and bundled source images with thumbnails    |
| `puzzle_images`    | Puzzle-specific images linked to `image_library`  |
| `games`            | Game sessions (in-progress and completed)         |
| `puzzle_pieces`    | Individual puzzle tiles with position tracking    |

The `difficulty_levels` table is auto-seeded on first launch with 4 rows.

## Project Structure

```
src/
├── db/                 # Drizzle schema + SQLite client
├── repositories/       # Data access layer (5 repositories)
├── viewmodels/         # Business logic hooks (6 ViewModels)
├── views/
│   ├── screens/        # 7 screens
│   └── components/     # 23 reusable UI components
├── navigation/         # Stack navigator setup
└── utils/              # Puzzle generator + formatting helpers
```

## Screens

| Screen           | Description                                                       |
| ---------------- | ----------------------------------------------------------------- |
| **Home**         | Main menu with new game, resume, gallery links, and quick stats   |
| **GameSettings** | Pick an image, set grid size, optional time limit and puzzle name |
| **Game**         | Core gameplay: board, piece tray, timer, pause, completion        |
| **Gallery**      | Browse completed and in-progress games, sort, search, delete      |
| **Statistics**   | Aggregated stats: times, difficulty breakdown, highlight games    |
| **Tutorial**     | Video tutorial and onboarding                                     |
| **ImageLibrary** | Browse, add, and manage source images                             |

## Testing

Jest with `better-sqlite3` for integration tests (database, repositories, game lifecycle) and unit tests for pure utility functions. 10 test files in `__tests__/`.

## Animations

Implemented with `react-native-reanimated`:

- Piece selection bounce (spring scale)
- Progress bar smooth transitions
- Confetti particle system on puzzle completion
