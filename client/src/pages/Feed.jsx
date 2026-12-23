import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

function PostCard({ post, me, onChange, onDelete, onError }) {
  const [comment, setComment] = useState('');

  async function call(path, body) {
    try {
      onChange(await api('/posts/' + post._id + path, { method: 'POST', body }));
    } catch (err) {
      onError(err.message);
    }
  }
  const sendComment = (e) => {
    e.preventDefault();
    if (comment.trim()) call('/comments', { text: comment }).then(() => setComment(''));
  };

  return (
    <div className="post">
      <div className="row">
        <strong className="grow">{post.author.name} <small className="muted">{new Date(post.createdAt).toLocaleString()}</small></strong>
        {post.author._id === me && <button className="danger sm" onClick={() => onDelete(post)}>Delete</button>}
      </div>
      <p>{post.text}</p>
      <button className={post.liked ? 'active sm' : 'secondary sm'} onClick={() => call('/like')}>
        {post.liked ? 'Liked' : 'Like'} ({post.likeCount})
      </button>
      {post.comments.map((c) => <div className="comment" key={c._id}><strong>{c.author}:</strong> {c.text}</div>)}
      <form className="row" onSubmit={sendComment}>
        <input placeholder="Write a comment..." maxLength={200} value={comment} onChange={(e) => setComment(e.target.value)} />
        <button className="secondary sm">Comment</button>
      </form>
    </div>
  );
}

export default function Feed() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [text, setText] = useState('');
  const [live, setLive] = useState(false);
  const [error, setError] = useState('');

  const upsert = (post) => setPosts((list) => list.some((p) => p._id === post._id)
    ? list.map((p) => (p._id === post._id ? post : p))
    : [post, ...list]);

  useEffect(() => { api('/posts').then(setPosts).catch((err) => setError(err.message)); }, []);

  // real time updates through a WebSocket (reconnects by itself)
  useEffect(() => {
    let socket;
    let timer;
    let stopped = false;
    function connect() {
      const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
      socket = new WebSocket(scheme + '://' + location.host + '/ws?token=' + localStorage.getItem('token'));
      socket.onopen = () => setLive(true);
      socket.onclose = () => {
        setLive(false);
        if (!stopped) timer = setTimeout(connect, 2000);
      };
      socket.onmessage = async (event) => {
        const { type, postId } = JSON.parse(event.data);
        if (type === 'delete') return setPosts((list) => list.filter((p) => p._id !== postId));
        try {
          upsert(await api('/posts/' + postId));
        } catch { /* the post may have been deleted meanwhile */ }
      };
    }
    connect();
    return () => { stopped = true; clearTimeout(timer); socket.close(); };
  }, []);

  async function create(e) {
    e.preventDefault();
    setError('');
    try {
      upsert(await api('/posts', { method: 'POST', body: { text } }));
      setText('');
    } catch (err) {
      setError(err.message);
    }
  }
  async function remove(post) {
    if (!window.confirm('Delete this post?')) return;
    try {
      await api('/posts/' + post._id, { method: 'DELETE' });
      setPosts((list) => list.filter((p) => p._id !== post._id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card">
      <div className="row">
        <h2 className="grow">Feed</h2>
        <span className={'live' + (live ? ' on' : '')}>{live ? 'Live' : 'Offline'}</span>
      </div>
      {error && <p className="error">{error}</p>}
      <form className="row" onSubmit={create}>
        <input required maxLength={280} placeholder="What is on your mind?" value={text} onChange={(e) => setText(e.target.value)} />
        <button>Post</button>
      </form>
      {posts.length === 0 && <p className="muted">No posts yet. Write the first one.</p>}
      {posts.map((p) => (
        <PostCard key={p._id} post={p} me={user._id} onChange={upsert} onDelete={remove} onError={setError} />
      ))}
    </div>
  );
}
