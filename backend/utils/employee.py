from flask import jsonify, request
import logging
import math

logger = logging.getLogger(__name__)

def get_employee_data(db):
    try:
        # Get query parameters
        page = int(request.args.get('page', 1))
        page_size = int(request.args.get('pageSize', 10))
        sort_by = request.args.get('sortBy', 'id')
        sort_order = request.args.get('sortOrder', 'asc')
        search = request.args.get('search', '').lower()
        company_filter = request.args.get('company', '')
        cert_filter = request.args.get('certFilter', '')  # 'with', 'without', or ''
        
        # Filter data
        filtered_data = db
        
        # Apply search filter
        if search:
            filtered_data = [
                record for record in filtered_data
                if (search in record.get('first_name', '').lower() or
                    search in record.get('last_name', '').lower() or
                    search in record.get('id', '').lower() or
                    search in record.get('company', '').lower())
            ]
        
        # Apply company filter
        if company_filter:
            filtered_data = [
                record for record in filtered_data
                if record.get('company', '').lower() == company_filter.lower()
            ]
        
        # Apply certificate filter
        if cert_filter == 'with':
            filtered_data = [
                record for record in filtered_data
                if record.get('cert_number') is not None and record.get('cert_number') != ''
            ]
        elif cert_filter == 'without':
            filtered_data = [
                record for record in filtered_data
                if record.get('cert_number') is None or record.get('cert_number') == ''
            ]
        
        # Sort data
        reverse = sort_order.lower() == 'desc'
        if sort_by in ['first_name', 'last_name', 'company', 'id', 'cert_number']:
            filtered_data.sort(
                key=lambda x: (x.get(sort_by) or '').lower() if isinstance(x.get(sort_by), str) else (x.get(sort_by) or ''),
                reverse=reverse
            )
        
        # Calculate pagination
        total_records = len(filtered_data)
        total_pages = math.ceil(total_records / page_size) if total_records > 0 else 1
        start_index = (page - 1) * page_size
        end_index = start_index + page_size
        paginated_data = filtered_data[start_index:end_index]
        
        # Get unique companies for filter options
        companies = list(set(record.get('company', '') for record in db if record.get('company')))
        companies = [c for c in companies if c]  # Remove empty strings
        companies.sort()
        
        response = {
            "data": paginated_data,
            "pagination": {
                "page": page,
                "pageSize": page_size,
                "total": total_records,
                "totalPages": total_pages,
                "hasNext": page < total_pages,
                "hasPrev": page > 1
            },
            "filters": {
                "companies": companies
            }
        }
        
        return jsonify(response), 200
        
    except Exception as e:
        logger.error(f"Error getting employee data: {e}")
        return jsonify({"error": str(e)}), 500

        