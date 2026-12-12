import { useEffect } from "react"

function App() {

  const healthcheck = async () =>{
    const res = await fetch("http://localhost:3000/api/health");
    const data = await res.json();

    console.log(data);
  }

  useEffect(() =>{
     healthcheck();
  },[])

  return (
    <div>App</div>
  )
}

export default App