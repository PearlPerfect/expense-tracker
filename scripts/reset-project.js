#!/usr/bin/env node

/**
 * This script resets the project to a blank state.
 * It moves the app directory to app-example and creates a new app directory with an index.tsx and _layout.tsx.
 */

const fs = require('fs');
const path = require('path');

const root = process.cwd();
const oldAppPath = path.join(root, 'app');
const newAppPath = path.join(root, 'app-example');

const newAppContent = `import { Text, View } from "react-native";

export default function Index() {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Text>Edit app/index.tsx to edit this screen.</Text>
    </View>
  );
}
`;

const newLayoutContent = `import { Stack } from "expo-router";

export default function RootLayout() {
  return <Stack />;
}
`;

if (fs.existsSync(oldAppPath)) {
  fs.renameSync(oldAppPath, newAppPath);
  console.log('Moved existing app directory to app-example');
}

if (!fs.existsSync(oldAppPath)) {
  fs.mkdirSync(oldAppPath);
  fs.writeFileSync(path.join(oldAppPath, 'index.tsx'), newAppContent);
  fs.writeFileSync(path.join(oldAppPath, '_layout.tsx'), newLayoutContent);
  console.log('Created new app directory with basic layout');
}