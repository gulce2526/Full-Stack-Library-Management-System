#!/usr/bin/env python3
"""
Promote a user to admin role using raw SQL.
Usage: python promote_to_admin.py --email user@example.com
"""
import argparse
import sys
from app.database import get_db_cursor
from app.core.config import settings


def promote_user_to_admin(email: str) -> bool:
    """
    Promote a user to admin role.

    Args:
        email: Email address of the user to promote

    Returns:
        True if successful, False otherwise
    """

    try:
        with get_db_cursor() as cursor:
            # 1. Find the admin role
            print("🔍 Searching for 'admin' role...")
            cursor.execute(
                "SELECT id FROM roles WHERE name = %s",
                ("admin",)
            )
            admin_role = cursor.fetchone()

            if not admin_role:
                print("❌ Error: 'admin' role not found in database.")
                print("   Please make sure the database was initialized with schema.sql")
                return False

            admin_role_id = admin_role["id"]
            print(f"✓ Found admin role (ID: {admin_role_id})")

            # 2. Find the user by email
            print(f"🔍 Searching for user '{email}'...")
            cursor.execute(
                "SELECT id, name, email, role_id FROM users WHERE email = %s",
                (email,)
            )
            user = cursor.fetchone()

            if not user:
                print(f"❌ Error: No user found with email '{email}'")
                print("   Available users:")

                # Show available users (helpful for debugging)
                cursor.execute("SELECT email, name FROM users LIMIT 10")
                users = cursor.fetchall()
                for u in users:
                    print(f"   - {u['email']} ({u['name']})")

                return False

            print(f"✓ Found user: {user['name']} ({user['email']})")

            # 3. Check if user is already admin
            if user["role_id"] == admin_role_id:
                print(f"ℹ️  User '{user['name']}' ({user['email']}) is already an admin.")
                return True

            # 4. Update user's role to admin
            print(f"🔄 Promoting user to admin...")
            cursor.execute(
                """
                UPDATE users
                SET role_id = %s
                WHERE id = %s
                RETURNING id, name, email, role_id
                """,
                (admin_role_id, user["id"])
            )
            updated_user = cursor.fetchone()

            # 5. Success message
            print("=" * 60)
            print(f"✅ SUCCESS! User '{updated_user['name']}' ({updated_user['email']}) is now ADMIN.")
            print(f"   Role ID changed from {user['role_id']} -> {updated_user['role_id']}")
            print("=" * 60)
            return True

    except Exception as e:
        print(f"❌ Error during database operation: {e}")
        return False


def main():
    """Main entry point with argument parsing."""
    parser = argparse.ArgumentParser(
        description="Promote a user to admin role",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python promote_to_admin.py --email admin@example.com
  python promote_to_admin.py -e user@domain.com

Note: This script uses the DATABASE_URL from your .env file.
Current DATABASE_URL host: {}
        """.format(settings.DATABASE_URL.split('@')[-1].split('/')[0] if '@' in settings.DATABASE_URL else 'N/A')
    )

    parser.add_argument(
        '--email', '-e',
        type=str,
        required=True,
        help='Email address of the user to promote to admin'
    )

    args = parser.parse_args()

    print("=" * 60)
    print("  PROMOTE USER TO ADMIN")
    print("=" * 60)
    print(f"Database: {settings.DATABASE_URL.split('@')[-1] if '@' in settings.DATABASE_URL else settings.DATABASE_URL}")
    print("=" * 60)

    # Validate email format
    if not args.email or '@' not in args.email:
        print("❌ Error: Invalid email format.")
        sys.exit(1)

    # Promote user
    success = promote_user_to_admin(args.email)

    # Exit with appropriate code
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
