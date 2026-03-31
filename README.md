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

| Command           | Description                         |
| ----------------- | ----------------------------------- |
| `npm start`       | Start Expo dev server               |
| `npm run android` | Start and open on Android device    |
| `npm run ios`     | Start and open on iOS simulator     |
| `npm run web`     | Start and open in a web browser     |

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
| Picker/dropdown   | `@react-native-picker/picker`                               |

## Architecture

The app follows the **MVVM** (Model-View-ViewModel) pattern:

- **Model** -- SQLite database accessed via Drizzle ORM through repository classes
- **ViewModel** -- Custom React hooks (`useHomeViewModel`, `useGameViewModel`, etc.) that own screen state and business logic
- **View** -- Screens and reusable components that consume ViewModels

## Database

SQLite database with 4 tables and 3 foreign-key relationships:

| Table              | Description                                       |
| ------------------ | ------------------------------------------------- |
| `difficulty_levels`| Seeded grid sizes (3x3 through 6x6)              |
| `puzzle_images`    | Saved source images                               |
| `games`            | Game sessions (in-progress and completed)         |
| `puzzle_pieces`    | Individual puzzle tiles with position tracking    |

The `difficulty_levels` table is auto-seeded on first launch with 4 rows.

## Project Structure

```
src/
├── db/                 # Drizzle schema + SQLite client
├── repositories/       # Data access layer (4 repositories)
├── viewmodels/         # Business logic hooks (5 ViewModels)
├── views/
│   ├── screens/        # 5 screens (Home, Settings, Game, Gallery, Statistics)
│   └── components/     # 21 reusable UI components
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

## Animations

Implemented with `react-native-reanimated`:

- Piece selection bounce (spring scale)
- Progress bar smooth transitions
- Confetti particle system on puzzle completion

## Plan

See [PLAN.md](./PLAN.md) for the full implementation plan including database schema diagrams, phase breakdown, and Figma-to-RN mapping table.
