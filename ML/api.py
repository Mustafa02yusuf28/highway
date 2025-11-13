from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import json
import pickle
import random
import numpy as np
from sklearn.linear_model import LinearRegression

MODEL_FILE = os.path.join(os.path.dirname(__file__), "mechanic_model.pkl")
MEMORY_FILE = os.path.join(os.path.dirname(__file__), "previous_searches.json")

# Training data (same as highway.py)
TRAIN_DATA = [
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

X = np.array([[d[0], d[1]] for d in TRAIN_DATA])
Y = np.array([d[2] for d in TRAIN_DATA])

def load_or_train_model():
    if not os.path.exists(MODEL_FILE):
        model = LinearRegression()
        model.fit(X, Y)
        with open(MODEL_FILE, "wb") as f:
            pickle.dump(model, f)
        return model
    with open(MODEL_FILE, "rb") as f:
        return pickle.load(f)

def load_memory():
    if os.path.exists(MEMORY_FILE):
        with open(MEMORY_FILE, "r") as f:
            return json.load(f)
    return {}

def save_memory(memory):
    with open(MEMORY_FILE, "w") as f:
        json.dump(memory, f, indent=2)

model = load_or_train_model()
memory = load_memory()

app = FastAPI(title="Highway Buddy ML API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PredictResponse(BaseModel):
    pincode: str
    distance: float
    cached: bool
    message: str

@app.get("/api/predict", response_model=PredictResponse)
def predict(pincode: str):
    pincode_str = pincode.strip()
    if not pincode_str.isdigit() or len(pincode_str) != 6:
        raise HTTPException(status_code=400, detail="Invalid pincode. Must be 6 digits.")

    if pincode_str in memory:
        dist = memory[pincode_str]["distance"]
        return PredictResponse(
            pincode=pincode_str,
            distance=dist,
            cached=True,
            message=f"Nearest mechanic is {dist} km away.",
        )

    # Predict new
    random.seed(int(pincode_str) % 1000)
    mechanic_density = random.randint(5, 20)
    features = np.array([[int(pincode_str), mechanic_density]])
    predicted_distance = float(model.predict(features)[0])
    predicted_distance = max(0.8, round(predicted_distance + random.uniform(-0.3, 0.3), 2))

    memory[pincode_str] = {"distance": predicted_distance}
    save_memory(memory)

    return PredictResponse(
        pincode=pincode_str,
        distance=predicted_distance,
        cached=False,
        message=f"Nearest mechanic is approximately {predicted_distance} km away in pincode {pincode_str}.",
    )

# Run with: uvicorn ML.api:app --reload --port 8000

