from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from psycopg2.errors import UniqueViolation
import psycopg2
from app.database import get_db
from app.schemas import UserCreate, UserResponse, Token, LoginRequest
from app.core.security import verify_password, get_password_hash, create_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, cursor=Depends(get_db)):
    """Register a new user with default 'user' role"""

    try:
        # Check if user already exists
        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (user_data.email,)
        )
        existing_user = cursor.fetchone()

        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )

        # Get the 'user' role
        cursor.execute(
            "SELECT id FROM roles WHERE name = %s",
            ("user",)
        )
        user_role = cursor.fetchone()

        if not user_role:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="User role not found in database"
            )

        # Create new user with RETURNING *
        cursor.execute(
            """
            INSERT INTO users (email, hashed_password, name, address, phone_num, role_id)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id, role_id, email, hashed_password, name, address, phone_num, create_date, is_deleted
            """,
            (
                user_data.email,
                get_password_hash(user_data.password),
                user_data.name,
                user_data.address,
                user_data.phone_num,
                user_role["id"]
            )
        )
        new_user = cursor.fetchone()

        return UserResponse(**new_user)

    except UniqueViolation:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )
    except psycopg2.Error as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error: {str(e)}"
        )


@router.post("/login", response_model=Token)
def login(login_data: LoginRequest, cursor=Depends(get_db)):
    """Login and return JWT token"""
    # user log in
    # Find user by email
    cursor.execute(
        "SELECT id, email, hashed_password, is_deleted FROM users WHERE email = %s",
        (login_data.email,)
    )
    user = cursor.fetchone()

    if not user or not verify_password(login_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if user["is_deleted"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account has been deleted"
        )

    # Create access token
    access_token = create_access_token(data={"sub": user["email"]})

    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/login/form", response_model=Token)
def login_form(
    form_data: OAuth2PasswordRequestForm = Depends(),
    cursor=Depends(get_db)
):
    """Login using OAuth2 form (for Swagger UI)"""

    # Find user by email (username field in form)
    cursor.execute(
        "SELECT id, email, hashed_password, is_deleted FROM users WHERE email = %s",
        (form_data.username,)
    )
    user = cursor.fetchone()

    if not user or not verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if user["is_deleted"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account has been deleted"
        )

    # Create access token
    access_token = create_access_token(data={"sub": user["email"]})

    return {"access_token": access_token, "token_type": "bearer"}
