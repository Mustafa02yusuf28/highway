import pickle
import random
import os
import json
import numpy as np
from sklearn.linear_model import LinearRegression

# ----------------------------
# STEP 1: Training Data (Fake realistic dataset)
# ----------------------------
# Format: [pincode_numeric, number_of_mechanics] → avg_distance
train_data = [
    [110001, 15, 1.5],
    [160055, 8, 2.5],
    [400001, 20, 1.2],
    [560001, 12, 1.8],
    [600001, 10, 2.0],
    [700001, 14, 1.6],
    [122001, 6, 3.0],
    [380001, 9, 2.3],
    [500001, 7, 2.8],
    [751001, 5, 3.5],
]

X = np.array([[d[0], d[1]] for d in train_data])
y = np.array([d[2] for d in train_data])

# ----------------------------
# STEP 2: Train model & save as PKL
# ----------------------------
model_filename = "mechanic_model.pkl"

if not os.path.exists(model_filename):
    model = LinearRegression()
    model.fit(X, y)
    with open(model_filename, "wb") as f:
        pickle.dump(model, f)
    print("✅ Model trained and saved as mechanic_model.pkl")
else:
    with open(model_filename, "rb") as f:
        model = pickle.load(f)
    print("📂 Loaded existing model from mechanic_model.pkl")

# ----------------------------
# STEP 3: Memory for previous lookups
# ----------------------------
memory_file = "previous_searches.json"

# Load memory if it exists
if os.path.exists(memory_file):
    with open(memory_file, "r") as f:
        memory = json.load(f)
else:
    memory = {}

# ----------------------------
# STEP 4: Prediction function
# ----------------------------
def predict_mechanic_distance(pincode):
    """
    Predicts approximate distance (in km) to the nearest mechanic
    using ML regression and local cache memory.
    """
    # If already searched before, return cached result
    if pincode in memory:
        prev_result = memory[pincode]
        return f"🔁 Nearest mechanic is {prev_result['distance']} km away."

    # Convert pincode to numeric features (using fake mechanic density)
    random.seed(int(pincode) % 1000)  # stable random seed per pincode
    mechanic_density = random.randint(5, 20)
    features = np.array([[int(pincode), mechanic_density]])

    # Predict using ML model
    predicted_distance = model.predict(features)[0]
    predicted_distance = max(0.8, round(predicted_distance + random.uniform(-0.3, 0.3), 2))

    # Save to memory
    memory[pincode] = {"distance": predicted_distance}
    with open(memory_file, "w") as f:
        json.dump(memory, f, indent=2)

    return f"Nearest mechanic is approximately {predicted_distance} km away in pincode {pincode}."

# ----------------------------
# STEP 5: Main program
# ----------------------------
def main():
    print("🚗 Highway Buddy - Mechanic Finder (ML Model)")
    print("--------------------------------------------------")

    while True:
        pincode = input("Enter your pincode (or 'exit' to quit): ").strip()
        if pincode.lower() == "exit":
            print("Goodbye 👋")
            break
        elif not pincode.isdigit() or len(pincode) != 6:
            print("❌ Please enter a valid 6-digit pincode.")
            continue

        result = predict_mechanic_distance(pincode)
        print(result)
        print()

if __name__ == "__main__":
    main()
