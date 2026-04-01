import time
from datetime import datetime

def pipeline_log(stage: str, message: str):
    """Print a timestamped pipeline log entry."""
    timestamp = datetime.now().strftime("%H:%M:%S.%f")[:-3]
    print(f"[{timestamp}] [{stage}] {message}")

class timed_stage:
    """Context manager that logs execution time for a pipeline stage."""
    def __init__(self, stage: str):
        self.stage = stage
        self.start = 0.0
        
    def __enter__(self):
        self.start = time.perf_counter()
        pipeline_log(self.stage, "Started")
        return self
        
    def __exit__(self, exc_type, exc_val, exc_tb):
        elapsed = (time.perf_counter() - self.start) * 1000
        if exc_type:
            pipeline_log(self.stage, f"Failed after {elapsed:.0f}ms — {exc_val}")
        else:
            pipeline_log(self.stage, f"Completed in {elapsed:.0f}ms")
        return False
