import boto3
import logging
from typing import Dict, Any, Optional
from botocore.client import Config
from botocore.exceptions import ClientError, NoCredentialsError
from app.core.config import settings

logger = logging.getLogger(__name__)

class S3Client:
    
    def __init__(self):
        self._client = None
        self._validate_config()
    
    def _validate_config(self):
        required_settings = [
            'AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'S3_BUCKET_NAME'
        ]
        
        missing = [setting for setting in required_settings if not getattr(settings, setting, None)]
        if missing:
            logger.warning(f"Missing S3 configuration: {missing}")
    
    @property
    def client(self):
        if self._client is None:
            try:
                self._client = boto3.client(
                    "s3",
                    region_name=settings.AWS_REGION,
                    aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                    aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                    config=Config(
                        signature_version="s3v4",
                        retries={'max_attempts': 3, 'mode': 'adaptive'}
                    ),
                )
                logger.info("S3 client initialized successfully")
            except NoCredentialsError:
                logger.error("AWS credentials not found")
                raise ValueError("AWS credentials not configured")
            except Exception as e:
                logger.error(f"Failed to initialize S3 client: {e}")
                raise
        
        return self._client
    
    def generate_presigned_post(
        self, 
        file_name: str, 
        content_type: str, 
        bucket: Optional[str] = None, 
        expires_in: int = 3600,
        max_file_size: int = 1024 * 1024 * 1024  # 1GB default
    ) -> Dict[str, Any]:
        bucket = bucket or settings.S3_BUCKET_NAME
        if not bucket:
            raise ValueError("S3 bucket name not configured")
        
        # Generate unique key with timestamp
        from datetime import datetime
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        key = f"uploads/{timestamp}_{file_name}"
        
        try:
            logger.info(f"Generating presigned POST for {file_name} in bucket {bucket}")
            
            response = self.client.generate_presigned_post(
                Bucket=bucket,
                Key=key,
                Fields={"Content-Type": content_type},
                Conditions=[
                    ["content-length-range", 0, max_file_size],
                    ["eq", "$Content-Type", content_type]
                ],
                ExpiresIn=expires_in,
            )
            
            logger.info(f"Generated presigned POST for key: {key}")
            return response
            
        except ClientError as e:
            logger.error(f"Failed to generate presigned POST: {e}")
            raise
        except Exception as e:
            logger.error(f"Unexpected error generating presigned POST: {e}")
            raise
    
    def download_file(self, s3_path: str, dest_path: str, bucket: Optional[str] = None) -> bool:
        bucket = bucket or settings.S3_BUCKET_NAME
        
        try:
            logger.info(f"Downloading {s3_path} from bucket {bucket} to {dest_path}")
            
            self.client.download_file(bucket, s3_path, dest_path)
            
            logger.info(f"Successfully downloaded {s3_path}")
            return True
            
        except ClientError as e:
            logger.error(f"Failed to download {s3_path}: {e}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error downloading {s3_path}: {e}")
            return False
    
    def file_exists(self, s3_path: str, bucket: Optional[str] = None) -> bool:
        bucket = bucket or settings.S3_BUCKET_NAME
        
        try:
            self.client.head_object(Bucket=bucket, Key=s3_path)
            return True
        except ClientError as e:
            if e.response['Error']['Code'] == '404':
                return False
            logger.error(f"Error checking if {s3_path} exists: {e}")
            return False
    
    def get_file_metadata(self, s3_path: str, bucket: Optional[str] = None) -> Optional[Dict[str, Any]]:
        bucket = bucket or settings.S3_BUCKET_NAME
        
        try:
            response = self.client.head_object(Bucket=bucket, Key=s3_path)
            return {
                'size': response.get('ContentLength'),
                'content_type': response.get('ContentType'),
                'last_modified': response.get('LastModified'),
                'etag': response.get('ETag'),
                'metadata': response.get('Metadata', {})
            }
        except ClientError as e:
            logger.error(f"Failed to get metadata for {s3_path}: {e}")
            return None
    
    def delete_file(self, s3_path: str, bucket: Optional[str] = None) -> bool:
        bucket = bucket or settings.S3_BUCKET_NAME
        
        try:
            logger.info(f"Deleting {s3_path} from bucket {bucket}")
            
            self.client.delete_object(Bucket=bucket, Key=s3_path)
            
            logger.info(f"Successfully deleted {s3_path}")
            return True
            
        except ClientError as e:
            logger.error(f"Failed to delete {s3_path}: {e}")
            return False

# Global instance
_s3_client: Optional[S3Client] = None

def get_s3_client() -> S3Client:
    global _s3_client
    if _s3_client is None:
        _s3_client = S3Client()
    return _s3_client

# Convenience functions for backward compatibility
def generate_presigned_post(file_name: str, content_type: str, bucket: Optional[str] = None, expires_in: int = 3600) -> Dict[str, Any]:
    client = get_s3_client()
    return client.generate_presigned_post(file_name, content_type, bucket, expires_in)

def download_from_s3(s3_path: str, dest_path: str, bucket: Optional[str] = None) -> bool:
    client = get_s3_client()
    return client.download_file(s3_path, dest_path, bucket)
