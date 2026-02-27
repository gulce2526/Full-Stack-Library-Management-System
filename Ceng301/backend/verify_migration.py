#!/usr/bin/env python3
"""
Verification script to ensure SQLAlchemy has been completely removed.
Run this to verify the migration was successful.
"""

import os
import sys
from pathlib import Path

def check_imports():
    """Check for any remaining SQLAlchemy imports"""
    print("🔍 Checking for SQLAlchemy imports...")

    forbidden_imports = [
        'sqlalchemy',
        'asyncpg',
        'alembic',
        'from app.models import'
    ]

    app_dir = Path('app')
    found_issues = []

    for py_file in app_dir.rglob('*.py'):
        with open(py_file, 'r') as f:
            lines = f.readlines()
            for line_num, line in enumerate(lines, 1):
                # Skip comments
                if line.strip().startswith('#'):
                    continue
                # Check for imports (not in comments)
                for forbidden in forbidden_imports:
                    if forbidden in line.lower() and ('import' in line.lower() or 'from' in line.lower()):
                        found_issues.append(f"{py_file}:{line_num}: Found '{forbidden}'")

    if found_issues:
        print("❌ Found SQLAlchemy references:")
        for issue in found_issues:
            print(f"   {issue}")
        return False
    else:
        print("✅ No SQLAlchemy imports found")
        return True

def check_requirements():
    """Check requirements.txt for proper dependencies"""
    print("\n🔍 Checking requirements.txt...")

    with open('requirements.txt', 'r') as f:
        content = f.read()

    # Should NOT have
    forbidden = ['sqlalchemy', 'asyncpg', 'alembic']
    # Should HAVE
    required = ['psycopg2-binary', 'fastapi', 'pydantic']

    issues = []

    for pkg in forbidden:
        if pkg in content.lower():
            issues.append(f"❌ Should NOT have: {pkg}")

    for pkg in required:
        if pkg not in content.lower():
            issues.append(f"❌ Missing required: {pkg}")

    if issues:
        for issue in issues:
            print(f"   {issue}")
        return False
    else:
        print("✅ requirements.txt is correct")
        return True

def check_files():
    """Check that old files are deleted"""
    print("\n🔍 Checking for deleted files...")

    should_not_exist = [
        'app/models.py',
        'alembic.ini',
        'alembic/'
    ]

    issues = []
    for path in should_not_exist:
        if os.path.exists(path):
            issues.append(f"❌ File should be deleted: {path}")

    if issues:
        for issue in issues:
            print(f"   {issue}")
        return False
    else:
        print("✅ All old files properly deleted")
        return True

def check_new_files():
    """Check that new files exist"""
    print("\n🔍 Checking for new files...")

    should_exist = [
        'schema.sql',
        'app/database.py'
    ]

    issues = []
    for path in should_exist:
        if not os.path.exists(path):
            issues.append(f"❌ Missing file: {path}")

    if issues:
        for issue in issues:
            print(f"   {issue}")
        return False
    else:
        print("✅ All new files present")
        return True

def check_database_url():
    """Check DATABASE_URL format"""
    print("\n🔍 Checking DATABASE_URL format...")

    # Check .env file
    if os.path.exists('.env'):
        with open('.env', 'r') as f:
            content = f.read()
            if 'postgresql+asyncpg' in content:
                print("❌ .env still has 'postgresql+asyncpg' format")
                return False
            elif 'postgresql://' in content:
                print("✅ .env has correct 'postgresql://' format")
                return True

    print("⚠️  .env file not found")
    return True

def main():
    print("=" * 60)
    print("SQLAlchemy to Raw SQL Migration Verification")
    print("=" * 60)

    checks = [
        check_imports(),
        check_requirements(),
        check_files(),
        check_new_files(),
        check_database_url()
    ]

    print("\n" + "=" * 60)
    if all(checks):
        print("✅ ALL CHECKS PASSED! Migration is complete.")
        print("=" * 60)
        return 0
    else:
        print("❌ SOME CHECKS FAILED! Please review above.")
        print("=" * 60)
        return 1

if __name__ == '__main__':
    sys.exit(main())
