import type { MobileNet } from "@tensorflow-models/mobilenet";

const FOOD_LABELS: Record<string, string> = {
  "granny smith": "apple",
  "mashed potato": "potato",
  "head cabbage": "cabbage",
  broccoli: "broccoli",
  cauliflower: "cauliflower",
  "spaghetti squash": "spaghetti squash",
  "acorn squash": "acorn squash",
  "butternut squash": "butternut squash",
  cucumber: "cucumber",
  artichoke: "artichoke",
  "bell pepper": "bell pepper",
  mushroom: "mushroom",
  strawberry: "strawberry",
  orange: "orange",
  lemon: "lemon",
  fig: "fig",
  pineapple: "pineapple",
  banana: "banana",
  jackfruit: "jackfruit",
  "custard apple": "custard apple",
  pomegranate: "pomegranate",
  corn: "corn",
};

let modelPromise: Promise<MobileNet> | null = null;

function loadModel(): Promise<MobileNet> {
  if (!modelPromise) {
    modelPromise = import("@tensorflow/tfjs")
      .then((tf) => tf.ready())
      .then(() => import("@tensorflow-models/mobilenet"))
      .then(({ load }) => load({ version: 2, alpha: 0.75 }))
      .catch((error: unknown) => {
        modelPromise = null;
        throw error;
      });
  }
  return modelPromise;
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not read the selected image."));
    image.src = dataUrl;
  });
}

export async function classifyIngredients(dataUrl: string): Promise<string[]> {
  const [model, image] = await Promise.all([loadModel(), loadImage(dataUrl)]);
  const predictions = await model.classify(image, 5);
  const ingredients = new Set<string>();

  for (const prediction of predictions) {
    if (prediction.probability < 0.15) continue;

    const label = prediction.className.split(",")[0].trim().toLowerCase();
    const ingredient = FOOD_LABELS[label];
    if (ingredient) ingredients.add(ingredient);
  }

  return Array.from(ingredients);
}
