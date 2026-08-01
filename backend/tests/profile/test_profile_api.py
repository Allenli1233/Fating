def test_update_profile_persists_matching_preferences(api_client):
    user_id = api_client.post('/api/demo/reset').json()['user']['id']

    response = api_client.put(
        f'/api/profile/{user_id}',
        json={
            'nickname': '星野',
            'age': 27,
            'city': '上海市',
            'avatar_key': 'water-moon',
            'relationship_goal': 'romance',
            'relationship_mode': 'resonant',
            'interests': ['电影', '徒步', '咖啡'],
            'visibility': {'nickname': True, 'city': False, 'interests': True},
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload['nickname'] == '星野'
    assert payload['relationship_goal'] == 'romance'
    assert payload['relationship_mode'] == 'resonant'
    assert payload['interests'] == ['电影', '徒步', '咖啡']
    assert payload['completion_score'] >= 50
    assert payload['points_balance'] >= 5
