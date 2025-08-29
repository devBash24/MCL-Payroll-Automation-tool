import json
from functools import lru_cache

class Database:
    def __init__(self, db_path):
        self.db_path = db_path
        self.db = self.load_db()
    
    def load_db(self):
        try:
            with open(self.db_path, 'r') as file:
                return json.load(file)
        except (FileNotFoundError, json.JSONDecodeError):
            raise Exception("Failed to load database")
        
    def save_db(self, data):
        with open(self.db_path, 'w') as file:
            json.dump(data, file, indent=4)
    

    def get_all_data(self):
        return self.db
    


    def init_db(self):
        if not self.db:
            self.db = self.load_db()
        return self.db