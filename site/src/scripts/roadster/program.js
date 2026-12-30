export async function linkProgram(gl,vertex,fragment){
  const parallel=gl.getExtension('KHR_parallel_shader_compile')
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  while(parallel&&gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)===false){
    if(gl.isContextLost())throw Error('WebGL context lost')
    await new Promise(requestAnimationFrame)
  }
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  return program
}
