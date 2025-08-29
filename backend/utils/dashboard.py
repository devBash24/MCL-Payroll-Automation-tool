from flask import jsonify
import logging

logger = logging.getLogger(__name__)
def get_app_data(db):
    """
    Get the dashboard data from the database
    Returns:
    list of objects with the following fields:
    {
        "id": string,
        "first_name": string,
        "last_name": string,
        "company": string,
        "cert_number": string,
    """
    try:
        return jsonify(db),200

    except Exception as e:
        logger.error(f"Error getting dashboard data: {e}")
        return jsonify({"error":"Failed to get dashboard data"}),500
    
    
    
    
    
    
    
   


