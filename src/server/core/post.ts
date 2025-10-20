import { context, reddit } from "@devvit/web/server";

export const createPost = async () => {
  const { subredditName } = context;
  if (!subredditName) {
    throw new Error("subredditName is required");
  }

  return await reddit.submitCustomPost({
    splash: { // Splash Screen Configuration
      appDisplayName: 'The Butterfly Effect', 
      backgroundUri: 'default-splash.png',
      buttonLabel: 'Enter the Garden',
      description: 'Where small choices create ripples across your community. Make a choice, change the world.',
      entryUri: 'index.html',
      heading: 'The Butterfly Effect',
      appIconUri: 'default-icon.png',
    },
    postData: {
      gameType: 'butterfly_effect',
      version: '1.0'
    },
    subredditName: subredditName,
    title: "🦋 The Butterfly Effect - Community Choice Game",
  });
};
