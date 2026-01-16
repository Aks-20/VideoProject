

from flask import Flask, request, jsonify
from flask_cors import CORS
from bson import ObjectId
from pymongo import MongoClient
import os


def create_app():
    """
    Application factory function that creates and configures the Flask app.
    This pattern allows for better testing and configuration management.
    
    Returns:
        Flask: Configured Flask application instance
    """
    # Initialize Flask application
    app = Flask(__name__)
    
    # Enable CORS to allow frontend (running on different port) to access the API
    CORS(app)

    # MongoDB connection setup
    # Get MongoDB URI from environment variable, default to local MongoDB
    mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    client = MongoClient(mongo_uri)
    
    # Connect to the database and collections
    # Database name: rtsp_overlay_app
    db = client["rtsp_overlay_app"]
    
    # Collections:
    # - overlays: Stores overlay objects (text/image) with position and size
    # - settings: Stores application settings like stream URL
    overlays_collection = db["overlays"]
    settings_collection = db["settings"]

    def serialize_overlay(doc):
        """
        Converts a MongoDB document to a JSON-serializable dictionary.
        MongoDB ObjectId is converted to string for JSON compatibility.
        
        Args:
            doc: MongoDB document containing overlay data
            
        Returns:
            dict: Serialized overlay with string ID and default values
        """
        return {
            "id": str(doc["_id"]),  # Convert ObjectId to string for JSON
            "type": doc.get("type"),
            "content": doc.get("content"),
            "x": doc.get("x", 0),  # Default position if not set
            "y": doc.get("y", 0),
            "width": doc.get("width", 200),  # Default dimensions if not set
            "height": doc.get("height", 50),
        }

    # ============================================================================
    # Overlay CRUD API Endpoints
    # ============================================================================
    
    @app.route("/api/overlays", methods=["GET"])
    def list_overlays():
        """
        GET /api/overlays
        Retrieves all overlays from the database.
        
        Returns:
            JSON array of all overlay objects
        """
        overlays = [serialize_overlay(o) for o in overlays_collection.find()]
        return jsonify(overlays)

    @app.route("/api/overlays", methods=["POST"])
    def create_overlay():
        """
        POST /api/overlays
        Creates a new overlay (text or image) with specified properties.
        
        Request Body:
            - type: "text" or "image"
            - content: Text content or image URL
            - x, y: Position coordinates (default: 50, 50)
            - width, height: Dimensions (default: 200, 50)
            
        Returns:
            JSON object of created overlay with generated ID (201 status)
        """
        data = request.json or {}
        overlay = {
            "type": data.get("type", "text"),  # Default to text overlay
            "content": data.get("content", ""),
            "x": data.get("x", 50),  # Default position
            "y": data.get("y", 50),
            "width": data.get("width", 200),  # Default dimensions
            "height": data.get("height", 50),
        }
        result = overlays_collection.insert_one(overlay)
        overlay["_id"] = result.inserted_id
        return jsonify(serialize_overlay(overlay)), 201

    @app.route("/api/overlays/<overlay_id>", methods=["GET"])
    def get_overlay(overlay_id):
        """
        GET /api/overlays/<overlay_id>
        Retrieves a specific overlay by its ID.
        
        Args:
            overlay_id: String representation of MongoDB ObjectId
            
        Returns:
            JSON object of the overlay, or 404 if not found, 400 if invalid ID
        """
        try:
            oid = ObjectId(overlay_id)  # Validate and convert string to ObjectId
        except Exception:
            return jsonify({"error": "Invalid overlay id"}), 400
        overlay = overlays_collection.find_one({"_id": oid})
        if not overlay:
            return jsonify({"error": "Not found"}), 404
        return jsonify(serialize_overlay(overlay))

    @app.route("/api/overlays/<overlay_id>", methods=["PUT"])
    def update_overlay(overlay_id):
        """
        PUT /api/overlays/<overlay_id>
        Updates an existing overlay. Only provided fields are updated (partial update).
        
        Args:
            overlay_id: String representation of MongoDB ObjectId
            
        Request Body:
            Any subset of overlay fields (type, content, x, y, width, height)
            
        Returns:
            JSON object of updated overlay, or 404 if not found, 400 if invalid ID or no fields
        """
        try:
            oid = ObjectId(overlay_id)
        except Exception:
            return jsonify({"error": "Invalid overlay id"}), 400
        data = request.json or {}
        
        # Build update dictionary with only non-None values (partial update)
        # This allows updating only specific fields without affecting others
        update_fields = {
            k: v
            for k, v in {
                "type": data.get("type"),
                "content": data.get("content"),
                "x": data.get("x"),
                "y": data.get("y"),
                "width": data.get("width"),
                "height": data.get("height"),
            }.items()
            if v is not None  # Only include fields that were actually provided
        }
        if not update_fields:
            return jsonify({"error": "No fields to update"}), 400
        
        # Update the document in MongoDB
        result = overlays_collection.update_one({"_id": oid}, {"$set": update_fields})
        if result.matched_count == 0:
            return jsonify({"error": "Not found"}), 404
        
        # Return the updated overlay
        overlay = overlays_collection.find_one({"_id": oid})
        return jsonify(serialize_overlay(overlay))

    @app.route("/api/overlays/<overlay_id>", methods=["DELETE"])
    def delete_overlay(overlay_id):
        """
        DELETE /api/overlays/<overlay_id>
        Deletes an overlay from the database.
        
        Args:
            overlay_id: String representation of MongoDB ObjectId
            
        Returns:
            JSON success message, or 404 if not found, 400 if invalid ID
        """
        try:
            oid = ObjectId(overlay_id)
        except Exception:
            return jsonify({"error": "Invalid overlay id"}), 400
        result = overlays_collection.delete_one({"_id": oid})
        if result.deleted_count == 0:
            return jsonify({"error": "Not found"}), 404
        return jsonify({"success": True})

    # ============================================================================
    # Settings API Endpoints
    # ============================================================================
    
    @app.route("/api/settings/stream-url", methods=["GET"])
    def get_stream_url():
        """
        GET /api/settings/stream-url
        Retrieves the current stream URL setting.
        
        Returns:
            JSON object with streamUrl (empty string if not set)
        """
        doc = settings_collection.find_one({"key": "streamUrl"})
        return jsonify({"streamUrl": doc.get("value") if doc else ""})

    @app.route("/api/settings/stream-url", methods=["PUT"])
    def set_stream_url():
        """
        PUT /api/settings/stream-url
        Updates or creates the stream URL setting.
        Uses upsert=True to create the document if it doesn't exist.
        
        Request Body:
            - streamUrl: The HLS/RTSP stream URL string
            
        Returns:
            JSON object with the saved streamUrl
        """
        data = request.json or {}
        stream_url = data.get("streamUrl", "")
        # upsert=True creates the document if it doesn't exist, otherwise updates it
        settings_collection.update_one(
            {"key": "streamUrl"}, {"$set": {"value": stream_url}}, upsert=True
        )
        return jsonify({"streamUrl": stream_url})

    # ============================================================================
    # Health Check Endpoint
    # ============================================================================
    
    @app.route("/api/health", methods=["GET"])
    def health():
        """
        GET /api/health
        Health check endpoint for monitoring and load balancers.
        
        Returns:
            JSON object with status "ok"
        """
        return jsonify({"status": "ok"})

    return app


# Create the Flask application instance
app = create_app()

# Run the application if this file is executed directly
if __name__ == "__main__":
    # Get port from environment variable or default to 5000
    port = int(os.getenv("PORT", "5000"))
    # Run on all interfaces (0.0.0.0) to allow external connections
    # debug=True enables auto-reload and detailed error pages (disable in production)
    app.run(host="0.0.0.0", port=port, debug=True)


