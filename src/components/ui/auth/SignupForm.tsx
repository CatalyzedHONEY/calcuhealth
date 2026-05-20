import { useState } from 'react'
import { supabase } from '@/lib/supabase/client'

export default function SignupForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')

  const handleSignup = async () => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    })

    if (error) {
      console.error(error)
      return
    }

    await supabase.from('profiles').insert({
      id: data.user?.id,
      clinic_id: crypto.randomUUID(),
      role: 'owner',
      full_name: name,
    })

    alert('Signup successful')
  }

  return (
    <div className="space-y-4">
      <input
        placeholder="Full Name"
        onChange={(e) => setName(e.target.value)}
      />

      <input
        placeholder="Email"
        onChange={(e) => setEmail(e.target.value)}
      />

      <input
        type="password"
        placeholder="Password"
        onChange={(e) => setPassword(e.target.value)}
      />

      <button onClick={handleSignup}>
        Sign Up
      </button>
    </div>
  )
}