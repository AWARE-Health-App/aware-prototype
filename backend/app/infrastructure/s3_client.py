"""
AWARE Health API — S3 Client Factory
======================================
Returns a configured boto3 S3 client.

Local dev:   AWS_ENDPOINT_URL=http://localstack:4566 → routes to LocalStack
Production:  AWS_ENDPOINT_URL unset → routes to real AWS S3

This single env-var switch means zero code changes are needed when
promoting from prototype to production.
"""

import boto3
from botocore.client import BaseClient
from app.core.config import settings


def get_s3_client() -> BaseClient:
    """
    Create and return a boto3 S3 client.

    If settings.aws_endpoint_url is set (local dev), boto3 is directed to
    LocalStack. If it is None (production), boto3 uses its default AWS
    endpoint resolution (real S3).
    """
    kwargs = {
        "region_name": settings.aws_default_region,
    }

    # Only pass endpoint_url when explicitly configured (local dev / CI)
    if settings.aws_endpoint_url:
        kwargs["endpoint_url"] = settings.aws_endpoint_url

    return boto3.client("s3", **kwargs)
