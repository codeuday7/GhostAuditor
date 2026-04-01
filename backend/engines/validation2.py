from typing import List
from models import Prediction

def validate_predictions(predictions: list[Prediction]) -> list[Prediction]:
    validated = []
    
    for p in predictions:
        # Rule 1: Drop probability < 0.5
        if p.probability < 0.5:
            continue
            
        # Rule 2: Drop if no evidence
        if not p.evidence:
            continue
            
        # Rule 3: Drop confidence < 0.6
        if p.confidence < 0.6:
            continue
            
        # Rule 4: Add validation note
        # We assign it to an extra dynamic attribute because it was requested by the prompt.
        # Alternatively, we convert the model_dump into a dict representing the JSON.
        # Standard Pydantic BaseModel might reject extra attributes, so we safely handle it.
        try:
            object.__setattr__(p, "validation_note", f"supported by {len(p.evidence)} findings")
        except:
            pass
            
        validated.append(p)
        
    return validated

if __name__ == "__main__":
    import json
    preds = [
        Prediction(threat="Test Low", probability=0.4, evidence=["ev1"], confidence=0.8),
        Prediction(threat="Test High", probability=0.9, evidence=["ev1", "ev2"], confidence=0.9)
    ]
    
    valid = validate_predictions(preds)
    for v in valid:
        dump = v.model_dump()
        if hasattr(v, "validation_note"):
            dump["validation_note"] = v.validation_note
        print(json.dumps(dump, indent=2))
