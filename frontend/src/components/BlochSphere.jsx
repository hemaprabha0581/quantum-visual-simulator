import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Sphere, Line } from '@react-three/drei'
import * as THREE from 'three'

function BlochAxes() {
  return (
    <>
      <Line points={[[-1.2, 0, 0], [1.2, 0, 0]]} color="#f472b6" lineWidth={1} />
      <Line points={[[0, -1.2, 0], [0, 1.2, 0]]} color="#22d3ee" lineWidth={1} />
      <Line points={[[0, 0, -1.2], [0, 0, 1.2]]} color="#facc15" lineWidth={1} />
    </>
  )
}

function clampToBloch(v) {
  const vec = new THREE.Vector3(v.x || 0, v.y || 0, v.z || 0)
  if (vec.length() > 1) vec.normalize()
  return vec
}

function AnimatedStateVector({ coord }) {
  const lineRef = useRef(null)
  const tipRef = useRef(null)
  const targetRef = useRef(new THREE.Vector3(0, 0, 1))
  const currentRef = useRef(new THREE.Vector3(0, 0, 1))
  const glowRef = useRef(null)

  useEffect(() => {
    targetRef.current.copy(clampToBloch(coord))
  }, [coord])

  const lineGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 1], 3))
    return geometry
  }, [])

  useFrame((state) => {
    currentRef.current.lerp(targetRef.current, 0.15)
    const c = currentRef.current

    if (lineRef.current) {
      const attrs = lineRef.current.geometry.attributes.position
      attrs.array[3] = c.x
      attrs.array[4] = c.y
      attrs.array[5] = c.z
      attrs.needsUpdate = true
    }

    if (tipRef.current) {
      tipRef.current.position.copy(c)
    }

    if (glowRef.current) {
      glowRef.current.emissiveIntensity = 0.65 + Math.sin(state.clock.elapsedTime * 4) * 0.2
    }
  })

  return (
    <>
      <line ref={lineRef} geometry={lineGeometry}>
        <lineBasicMaterial color="#34d399" linewidth={2} />
      </line>
      <mesh ref={tipRef}>
        <sphereGeometry args={[0.045, 24, 24]} />
        <meshStandardMaterial ref={glowRef} color="#6ee7b7" emissive="#10b981" emissiveIntensity={0.8} />
      </mesh>
    </>
  )
}

function BlochSphere({ blochCoordinates }) {
  const coord = blochCoordinates?.[0] || { x: 0, y: 0, z: 1 }

  return (
    <section className="glass neon-border rounded-xl p-4">
      <header className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wide text-cyan-200">Bloch Sphere</h3>
        <span className="text-xs text-slate-300">Qubit 0 projection</span>
      </header>
      <div className="h-[280px] w-full rounded-lg border border-slate-700/80 bg-slate-950/80">
        <Canvas camera={{ position: [2.4, 1.7, 2.4], fov: 50 }}>
          <color attach="background" args={['#020617']} />
          <ambientLight intensity={0.5} />
          <pointLight position={[4, 4, 4]} intensity={1} />
          <Suspense fallback={null}>
            <Sphere args={[1, 48, 48]}>
              <meshStandardMaterial color="#1e293b" transparent opacity={0.35} wireframe />
            </Sphere>
            <BlochAxes />
            <AnimatedStateVector coord={coord} />
          </Suspense>
          <OrbitControls enablePan={false} />
        </Canvas>
      </div>
    </section>
  )
}

export default BlochSphere
