import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_create_and_list_course(client: AsyncClient):
    # 1. Login as dev admin
    login_res = await client.post("/api/auth/dev/login")
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create Course
    course_data = {
        "title": "Pytest Course",
        "description": "Testing with Pytest",
        "thumbnail_url": "",
        "is_published": True,
        "estimated_duration": 60
    }
    res = await client.post("/api/courses/", json=course_data, headers=headers)
    assert res.status_code == 200
    created_course = res.json()
    assert created_course["title"] == "Pytest Course"
    
    # 3. List Courses
    res_list = await client.get("/api/courses/", headers=headers)
    assert res_list.status_code == 200
    courses = res_list.json()
    assert len(courses) >= 1
    assert any(c["id"] == created_course["id"] for c in courses)

@pytest.mark.asyncio
async def test_get_course_detail(client: AsyncClient):
    # 1. Login
    login_res = await client.post("/api/auth/dev/login")
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    
    # 2. Create
    course_data = {"title": "Detail Test", "description": "Desc", "is_published": True}
    create_res = await client.post("/api/courses/", json=course_data, headers=headers)
    course_id = create_res.json()["id"]

    # 3. Get Detail
    res = await client.get(f"/api/courses/{course_id}", headers=headers)
    assert res.status_code == 200
    assert res.json()["title"] == "Detail Test"
